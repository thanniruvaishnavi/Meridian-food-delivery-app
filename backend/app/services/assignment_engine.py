import math
from datetime import datetime, timedelta
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes true spherical geodesic distance in km using the Haversine formula."""
    R = 6371.0  # Earth's radius in kilometers
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return round(R * c, 3)

from app.models.delivery import DeliveryPartnerProfile
from app.models.order import Order, OrderPriority
from app.models.restaurant import Restaurant

DEFAULT_LAT = 17.3850
DEFAULT_LNG = 78.4867

# Speed in km/h based on vehicle type
VEHICLE_SPEEDS_KMH = {
    "bike": 25.0,
    "scooter": 32.0,
    "car": 28.0,
    "bicycle": 18.0
}

def estimate_travel_time_minutes(distance_km: float, vehicle_type: str = "bike") -> float:
    """Estimates travel time in minutes based on distance and vehicle type in city traffic."""
    speed = VEHICLE_SPEEDS_KMH.get(vehicle_type.lower(), 25.0)
    # distance / speed * 60 minutes + 2 min buffer for city signals
    travel_time = (distance_km / speed) * 60.0 + 2.0
    return round(travel_time, 1)


async def calculate_fulfillment_score(
    partner: DeliveryPartnerProfile,
    order: Order,
    restaurant: Restaurant
) -> dict:
    """
    Intelligent Fulfillment Score Engine (PPT Slide 7):
    Calculates a multi-factor score (0 - 100+) using:
    1. Geodesic Distance (Partner -> Restaurant -> Customer)
    2. Total Estimated Time of Arrival (ETA)
    3. Kitchen Preparation Time Synchronization
    4. Order Priority (Low, Normal, High, Urgent)
    5. Partner Workload Balancing
    6. Partner Rating & Real-Time Availability
    """
    # ── 1. Coordinate Normalization ──────────────────────────────────────────
    p_lat = partner.current_latitude if partner.current_latitude is not None else DEFAULT_LAT
    p_lng = partner.current_longitude if partner.current_longitude is not None else DEFAULT_LNG
    r_lat = restaurant.latitude if restaurant.latitude is not None else DEFAULT_LAT
    r_lng = restaurant.longitude if restaurant.longitude is not None else DEFAULT_LNG
    c_lat = order.delivery_latitude if order.delivery_latitude is not None else DEFAULT_LAT
    c_lng = order.delivery_longitude if order.delivery_longitude is not None else DEFAULT_LNG

    # ── 2. Distance Calculations ─────────────────────────────────────────────
    try:
        dist_partner_to_rest_km = haversine_distance_km(p_lat, p_lng, r_lat, r_lng)
    except Exception:
        dist_partner_to_rest_km = 3.0

    try:
        dist_rest_to_cust_km = haversine_distance_km(r_lat, r_lng, c_lat, c_lng)
    except Exception:
        dist_rest_to_cust_km = 4.0

    # Distance score: closer to restaurant is better (benchmark: 0 to 10 km)
    distance_score = max(0.0, 100.0 - (dist_partner_to_rest_km * 10.0))

    # ── 3. Travel Time & Preparation Time Consideration ──────────────────────
    vehicle = partner.vehicle_type or "bike"
    travel_to_rest_mins = estimate_travel_time_minutes(dist_partner_to_rest_km, vehicle)
    travel_to_cust_mins = estimate_travel_time_minutes(dist_rest_to_cust_km, vehicle)

    total_prep_mins = float(restaurant.avg_prep_time_minutes or 20.0)

    # Calculate remaining kitchen preparation time
    now = datetime.utcnow()
    created_at = order.created_at or now
    elapsed_prep_mins = max(0.0, (now - created_at).total_seconds() / 60.0)
    remaining_prep_mins = max(0.0, total_prep_mins - elapsed_prep_mins)

    # Preparation-time synchronization:
    # Ideal driver arrival delta: driver arrives when food is ready.
    # Delta = travel_to_rest - remaining_prep
    # (If delta is 0, driver arrives right as food comes out of the kitchen!)
    sync_delta_mins = abs(travel_to_rest_mins - remaining_prep_mins)
    prep_sync_score = max(0.0, 100.0 - (sync_delta_mins * 4.0))

    # ── 4. Total ETA Calculation ─────────────────────────────────────────────
    # Food is ready after max(travel_to_rest, remaining_prep), then delivered to customer
    # + 3 min pickup handover buffer
    handover_buffer_mins = 3.0
    total_delivery_eta_mins = (
        max(travel_to_rest_mins, remaining_prep_mins) +
        travel_to_cust_mins +
        handover_buffer_mins
    )

    # ETA score: Benchmark ideal is 20-35 mins. Penalize long ETAs.
    eta_score = max(0.0, 100.0 - max(0.0, (total_delivery_eta_mins - 20.0) * 2.5))

    # ── 5. Workload & Rating & Availability ──────────────────────────────────
    workload = float(partner.workload_score if partner.workload_score is not None else 0.0)
    workload_score = max(0.0, (1.0 - workload) * 100.0)

    rating = float(partner.rating if partner.rating is not None else 4.5)
    rating_score = min(100.0, rating * 20.0)

    availability_score = 100.0 if partner.is_available else 20.0

    # ── 6. Order Priority Consideration ──────────────────────────────────────
    # Dynamic weighting depending on order urgency
    priority = getattr(order, "priority", OrderPriority.NORMAL)
    if isinstance(priority, str):
        try:
            priority = OrderPriority(priority.lower())
        except ValueError:
            priority = OrderPriority.NORMAL

    if priority == OrderPriority.URGENT:
        # Urgent orders prioritize ETA, Distance, and low driver workload
        w_eta = 0.30
        w_dist = 0.25
        w_prep = 0.20
        w_workload = 0.15
        w_rating = 0.05
        w_avail = 0.05
        priority_multiplier = 1.25
        # Heavy penalty if driver already has high workload for urgent order
        if workload > 0.5:
            workload_score *= 0.5
    elif priority == OrderPriority.HIGH:
        w_eta = 0.25
        w_dist = 0.25
        w_prep = 0.20
        w_workload = 0.15
        w_rating = 0.08
        w_avail = 0.07
        priority_multiplier = 1.15
    elif priority == OrderPriority.LOW:
        # Low priority orders optimize for workload balance and efficiency
        w_workload = 0.30
        w_dist = 0.20
        w_prep = 0.20
        w_eta = 0.15
        w_rating = 0.05
        w_avail = 0.10
        priority_multiplier = 0.95
    else: # NORMAL
        w_dist = 0.20
        w_eta = 0.20
        w_prep = 0.20
        w_workload = 0.20
        w_rating = 0.10
        w_avail = 0.10
        priority_multiplier = 1.0

    base_score = (
        distance_score * w_dist +
        eta_score * w_eta +
        prep_sync_score * w_prep +
        workload_score * w_workload +
        rating_score * w_rating +
        availability_score * w_avail
    )

    final_score = round(base_score * priority_multiplier, 2)

    return {
        "final_score": final_score,
        "total_eta_mins": round(total_delivery_eta_mins, 1),
        "travel_to_rest_mins": travel_to_rest_mins,
        "travel_to_cust_mins": travel_to_cust_mins,
        "remaining_prep_mins": round(remaining_prep_mins, 1),
        "dist_partner_to_rest_km": round(dist_partner_to_rest_km, 2),
        "priority": priority.value,
        "breakdown": {
            "distance_score": round(distance_score, 1),
            "eta_score": round(eta_score, 1),
            "prep_sync_score": round(prep_sync_score, 1),
            "workload_score": round(workload_score, 1),
            "rating_score": round(rating_score, 1),
            "priority_multiplier": priority_multiplier
        }
    }


async def find_best_delivery_partner(
    db: AsyncSession,
    order: Order,
    restaurant: Restaurant,
    exclude_ids: list[UUID] = []
) -> tuple[DeliveryPartnerProfile | None, dict | None]:
    """
    Finds the best delivery partner based on ETA, preparation time,
    priority, distance, and workload. Returns (best_partner, score_details).
    """
    # 1. First search online partners
    query = select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.is_available == True)
    result = await db.execute(query)
    partners = result.scalars().all()

    # 2. Fallback to any partner if none online
    if not partners:
        fallback_query = select(DeliveryPartnerProfile)
        fallback_res = await db.execute(fallback_query)
        partners = fallback_res.scalars().all()

    if not partners:
        return None, None

    best_partner = None
    best_score_data = None
    best_score = -1.0

    for partner in partners:
        if partner.user_id in exclude_ids:
            continue
        score_data = await calculate_fulfillment_score(partner, order, restaurant)
        if score_data["final_score"] > best_score:
            best_score = score_data["final_score"]
            best_partner = partner
            best_score_data = score_data

    return best_partner, best_score_data
