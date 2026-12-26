from uuid import UUID
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.order import Order, OrderStatus
from app.models.restaurant import Restaurant
from app.models.delivery import DeliveryPartnerProfile
from app.services.redis_client import publish_event
from app.services.assignment_engine import find_best_delivery_partner

class OrderOrchestrator:
    def __init__(self, db: AsyncSession, redis_client=None):
        self.db = db
        self.redis = redis_client
    
    async def process_new_order(self, order: Order) -> Order:
        order.status = OrderStatus.PENDING
        
        # Calculate initial estimated delivery time based on prep time + travel
        try:
            restaurant_result = await self.db.execute(
                select(Restaurant).where(Restaurant.id == order.restaurant_id)
            )
            restaurant = restaurant_result.scalars().first()
            prep_mins = float(restaurant.avg_prep_time_minutes if restaurant else 20.0)
            order.estimated_delivery_time = datetime.utcnow() + timedelta(minutes=int(prep_mins + 15.0))
        except Exception:
            order.estimated_delivery_time = datetime.utcnow() + timedelta(minutes=35)

        self.db.add(order)
        await self.db.commit()
        await self.db.refresh(order)
        await self._publish_order_event(order, "order_created")
        return order
    
    async def confirm_order(self, order_id: UUID) -> Order:
        order = await self._update_order_status(order_id, OrderStatus.CONFIRMED)
        await self._publish_order_event(order, "order_confirmed")
        return order
    
    async def start_preparing(self, order_id: UUID) -> Order:
        order = await self._get_order(order_id)
        order.status = OrderStatus.PREPARING
        
        # Proactively find delivery partner while food is being prepared
        if not order.delivery_partner_id:
            await self._auto_assign_partner(order)
            
        await self.db.commit()
        await self.db.refresh(order)
        await self._publish_order_event(order, "order_preparing")
        return order
    
    async def mark_ready_for_pickup(self, order_id: UUID) -> Order:
        order = await self._get_order(order_id)
        order.status = OrderStatus.READY_FOR_PICKUP
        
        # If still unassigned, search and assign best available partner
        if not order.delivery_partner_id:
            assigned = await self._auto_assign_partner(order)
            if not assigned:
                order.status = OrderStatus.READY_FOR_PICKUP
        
        await self.db.commit()
        await self.db.refresh(order)
        event_name = "order_assigned" if order.delivery_partner_id else "order_ready"
        await self._publish_order_event(order, event_name)
        return order
    
    async def _auto_assign_partner(self, order: Order) -> bool:
        """Finds and assigns the best partner using AssignmentEngine (ETA, Prep Time, Priority, Distance, Workload)"""
        try:
            restaurant_result = await self.db.execute(
                select(Restaurant).where(Restaurant.id == order.restaurant_id)
            )
            restaurant = restaurant_result.scalars().first()
            if not restaurant:
                return False
                
            best_partner, score_data = await find_best_delivery_partner(self.db, order, restaurant)
            if best_partner:
                order.delivery_partner_id = best_partner.user_id
                order.status = OrderStatus.ASSIGNED
                best_partner.current_order_id = order.id
                best_partner.workload_score = min(1.0, float(best_partner.workload_score or 0.0) + 0.25)

                if score_data and "total_eta_mins" in score_data:
                    order.estimated_delivery_time = datetime.utcnow() + timedelta(minutes=int(score_data["total_eta_mins"]))

                return True
        except Exception as e:
            print(f"⚠️ Auto-assign partner failed: {e}")
        return False
    
    async def assign_delivery_partner(self, order_id: UUID, partner_id: UUID) -> Order:
        order = await self._get_order(order_id)
        order.delivery_partner_id = partner_id
        order.status = OrderStatus.ASSIGNED
        
        # Update partner workload and calculate updated ETA
        partner_res = await self.db.execute(
            select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == partner_id)
        )
        partner = partner_res.scalars().first()
        if partner:
            partner.current_order_id = order.id
            partner.workload_score = min(1.0, float(partner.workload_score or 0.0) + 0.25)
            
            try:
                restaurant_res = await self.db.execute(
                    select(Restaurant).where(Restaurant.id == order.restaurant_id)
                )
                restaurant = restaurant_res.scalars().first()
                if restaurant:
                    from app.services.assignment_engine import calculate_fulfillment_score
                    score_data = await calculate_fulfillment_score(partner, order, restaurant)
                    order.estimated_delivery_time = datetime.utcnow() + timedelta(minutes=int(score_data["total_eta_mins"]))
            except Exception as e:
                print(f"⚠️ Could not recalculate ETA on assign: {e}")

        await self.db.commit()
        await self.db.refresh(order)
        await self._publish_order_event(order, "order_assigned")
        return order
    
    async def partner_rejected(self, order_id: UUID, partner_id: UUID) -> Order:
        order = await self._get_order(order_id)
        order.retry_count += 1
        order.delivery_partner_id = None
        order.status = OrderStatus.READY_FOR_PICKUP
        
        if order.retry_count >= order.max_retries:
            return await self.cancel_order(order_id, "No delivery partners available")
        
        # Try finding another partner excluding the one who rejected
        try:
            restaurant_res = await self.db.execute(
                select(Restaurant).where(Restaurant.id == order.restaurant_id)
            )
            restaurant = restaurant_res.scalars().first()
            if restaurant:
                new_partner, score_data = await find_best_delivery_partner(self.db, order, restaurant, exclude_ids=[partner_id])
                if new_partner:
                    order.delivery_partner_id = new_partner.user_id
                    order.status = OrderStatus.ASSIGNED
                    if score_data and "total_eta_mins" in score_data:
                        order.estimated_delivery_time = datetime.utcnow() + timedelta(minutes=int(score_data["total_eta_mins"]))
        except Exception as e:
            print(f"⚠️ Re-assign after rejection failed: {e}")

        await self.db.commit()
        await self.db.refresh(order)
        event_name = "order_assigned" if order.delivery_partner_id else "order_ready"
        await self._publish_order_event(order, event_name)
        return order
    
    async def pickup_order(self, order_id: UUID, partner_id: UUID) -> Order:
        order = await self._get_order(order_id)
        order.status = OrderStatus.PICKED_UP
        order.delivery_partner_id = partner_id
        await self.db.commit()
        await self.db.refresh(order)
        await self._publish_order_event(order, "order_picked_up")
        return order
    
    async def deliver_order(self, order_id: UUID, partner_id: UUID) -> Order:
        order = await self._get_order(order_id)
        order.status = OrderStatus.DELIVERED
        order.actual_delivery_time = datetime.utcnow()
        
        # Free up partner workload and increment deliveries
        partner_res = await self.db.execute(
            select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == partner_id)
        )
        partner = partner_res.scalars().first()
        if partner:
            partner.current_order_id = None
            partner.total_deliveries = (partner.total_deliveries or 0) + 1
            partner.workload_score = max(0.0, float(partner.workload_score or 0.25) - 0.25)

        await self.db.commit()
        await self.db.refresh(order)
        await self._publish_order_event(order, "order_delivered")
        return order
    
    async def cancel_order(self, order_id: UUID, reason: str) -> Order:
        order = await self._get_order(order_id)
        order.status = OrderStatus.CANCELLED
        await self.db.commit()
        await self.db.refresh(order)
        await self._publish_order_event(order, "order_cancelled", {"reason": reason})
        return order
    
    async def _get_order(self, order_id: UUID) -> Order:
        result = await self.db.execute(select(Order).where(Order.id == order_id))
        order = result.scalars().first()
        if not order:
            raise ValueError(f"Order {order_id} not found")
        return order
        
    async def _publish_order_event(self, order: Order, event_type: str, extra_data: dict = {}):
        status_val = order.status.value if hasattr(order.status, "value") else str(order.status)
        priority_val = order.priority.value if hasattr(order.priority, "value") else str(order.priority)
        data = {
            "order_id": str(order.id),
            "status": status_val,
            "priority": priority_val,
            "estimated_delivery_time": order.estimated_delivery_time.isoformat() if order.estimated_delivery_time else None,
            "delivery_partner_id": str(order.delivery_partner_id) if order.delivery_partner_id else None,
            **extra_data
        }
        try:
            await publish_event(f"order:{order.id}", event_type, data)
            await publish_event(f"user:{order.customer_id}", event_type, data)
            await publish_event(f"user:{order.restaurant_id}", event_type, data)
            if order.delivery_partner_id:
                await publish_event(f"user:{order.delivery_partner_id}", event_type, data)
        except Exception as e:
            print(f"⚠️ Event publish warning: {e}")
    
    async def _update_order_status(self, order_id: UUID, new_status: OrderStatus) -> Order:
        order = await self._get_order(order_id)
        order.status = new_status
        await self.db.commit()
        await self.db.refresh(order)
        return order
