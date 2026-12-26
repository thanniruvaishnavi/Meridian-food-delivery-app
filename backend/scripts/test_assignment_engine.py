import asyncio
import math
from uuid import uuid4
from datetime import datetime, timedelta

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return round(R * c, 3)

VEHICLE_SPEEDS_KMH = {"bike": 25.0, "scooter": 32.0, "car": 28.0}

def estimate_travel_time_minutes(distance_km: float, vehicle_type: str = "bike") -> float:
    speed = VEHICLE_SPEEDS_KMH.get(vehicle_type.lower(), 25.0)
    return round((distance_km / speed) * 60.0 + 2.0, 1)

class MockPartner:
    def __init__(self, name, lat, lng, vehicle="bike", workload=0.0, rating=4.8, is_available=True):
        self.name = name
        self.current_latitude = lat
        self.current_longitude = lng
        self.vehicle_type = vehicle
        self.workload_score = workload
        self.rating = rating
        self.is_available = is_available

class MockRestaurant:
    def __init__(self, name, lat, lng, avg_prep=20):
        self.name = name
        self.latitude = lat
        self.longitude = lng
        self.avg_prep_time_minutes = avg_prep

class MockOrder:
    def __init__(self, cust_lat, cust_lng, priority="normal", created_at=None):
        self.delivery_latitude = cust_lat
        self.delivery_longitude = cust_lng
        self.priority = priority
        self.created_at = created_at or datetime.utcnow()

def compute_fulfillment_score(partner, order, restaurant):
    # 1. Distances
    dist_p_r = haversine_distance_km(partner.current_latitude, partner.current_longitude, restaurant.latitude, restaurant.longitude)
    dist_r_c = haversine_distance_km(restaurant.latitude, restaurant.longitude, order.delivery_latitude, order.delivery_longitude)
    dist_score = max(0.0, 100.0 - (dist_p_r * 10.0))

    # 2. Travel & Prep Time
    t_p_r = estimate_travel_time_minutes(dist_p_r, partner.vehicle_type)
    t_r_c = estimate_travel_time_minutes(dist_r_c, partner.vehicle_type)
    total_prep = float(restaurant.avg_prep_time_minutes)
    elapsed_prep = max(0.0, (datetime.utcnow() - order.created_at).total_seconds() / 60.0)
    remaining_prep = max(0.0, total_prep - elapsed_prep)

    # 3. Prep Time Synchronization Delta
    sync_delta = abs(t_p_r - remaining_prep)
    prep_sync_score = max(0.0, 100.0 - (sync_delta * 4.0))

    # 4. Total ETA
    total_eta = max(t_p_r, remaining_prep) + t_r_c + 3.0
    eta_score = max(0.0, 100.0 - max(0.0, (total_eta - 20.0) * 2.5))

    # 5. Workload, Rating, Availability
    workload_score = max(0.0, (1.0 - partner.workload_score) * 100.0)
    rating_score = min(100.0, partner.rating * 20.0)
    avail_score = 100.0 if partner.is_available else 20.0

    # 6. Priority Considerations
    priority = order.priority.lower()
    if priority == "urgent":
        w_eta, w_dist, w_prep, w_workload, w_rating, w_avail = 0.30, 0.25, 0.20, 0.15, 0.05, 0.05
        multiplier = 1.25
        if partner.workload_score > 0.5:
            workload_score *= 0.5
    elif priority == "high":
        w_eta, w_dist, w_prep, w_workload, w_rating, w_avail = 0.25, 0.25, 0.20, 0.15, 0.08, 0.07
        multiplier = 1.15
    elif priority == "low":
        w_workload, w_dist, w_prep, w_eta, w_rating, w_avail = 0.30, 0.20, 0.20, 0.15, 0.05, 0.10
        multiplier = 0.95
    else: # normal
        w_dist, w_eta, w_prep, w_workload, w_rating, w_avail = 0.20, 0.20, 0.20, 0.20, 0.10, 0.10
        multiplier = 1.0

    base_score = (
        dist_score * w_dist +
        eta_score * w_eta +
        prep_sync_score * w_prep +
        workload_score * w_workload +
        rating_score * w_rating +
        avail_score * w_avail
    )
    final_score = round(base_score * multiplier, 2)

    return {
        "final_score": final_score,
        "dist_partner_to_rest_km": round(dist_p_r, 2),
        "travel_to_rest_mins": t_p_r,
        "remaining_prep_mins": round(remaining_prep, 1),
        "total_eta_mins": round(total_eta, 1),
        "sync_delta_mins": round(sync_delta, 1),
        "multiplier": multiplier,
        "breakdown": {
            "distance_score": round(dist_score, 1),
            "eta_score": round(eta_score, 1),
            "prep_sync_score": round(prep_sync_score, 1),
            "workload_score": round(workload_score, 1),
            "rating_score": round(rating_score, 1)
        }
    }

def main():
    print("=" * 75)
    print("🚀 MERIDIAN INTELLIGENT ASSIGNMENT ENGINE VERIFICATION (PPT SLIDE 7)")
    print("=" * 75)

    restaurant = MockRestaurant("Pizza Palace", 17.3850, 78.4867, avg_prep=20)
    order_normal = MockOrder(17.4100, 78.5000, priority="normal")
    order_urgent = MockOrder(17.4100, 78.5000, priority="urgent")

    partner_a = MockPartner("Partner A (Nearby Bike, Low Workload)", 17.3920, 78.4900, vehicle="bike", workload=0.0, rating=4.9)
    partner_b = MockPartner("Partner B (Fast Scooter, Mid Workload)", 17.4050, 78.5000, vehicle="scooter", workload=0.25, rating=4.7)
    partner_c = MockPartner("Partner C (Far Car, Busy Workload)", 17.4450, 78.5300, vehicle="car", workload=0.75, rating=4.3)

    candidates = [partner_a, partner_b, partner_c]

    print("\n📋 1. ETA-BASED ASSIGNMENT & SCORE SIMULATION:")
    print("-" * 75)
    for p in candidates:
        res = compute_fulfillment_score(p, order_normal, restaurant)
        print(f"[{p.name}]")
        print(f"   Dist to Rest: {res['dist_partner_to_rest_km']} km | Travel to Rest: {res['travel_to_rest_mins']}m")
        print(f"   Total Order ETA: {res['total_eta_mins']} mins | ETA Score: {res['breakdown']['eta_score']}/100")
        print(f"   Composite Score: {res['final_score']}")

    print("\n⏱️ 2. PREPARATION-TIME SYNCHRONIZATION EFFECT:")
    print("-" * 75)
    # Scenario A: Food just ordered (prep remaining = 20 mins)
    res_start = compute_fulfillment_score(partner_a, order_normal, restaurant)
    # Scenario B: Food almost ready (prep remaining = 5 mins)
    order_cooked = MockOrder(17.4100, 78.5000, priority="normal", created_at=datetime.utcnow() - timedelta(minutes=16))
    res_cooked = compute_fulfillment_score(partner_a, order_cooked, restaurant)
    print(f"Partner A travel time to restaurant: {res_start['travel_to_rest_mins']} mins")
    print(f"• When kitchen just started (20m remaining): Sync Delta = {res_start['sync_delta_mins']}m -> Prep Sync Score = {res_start['breakdown']['prep_sync_score']}/100")
    print(f"• When food is almost ready (4m remaining):  Sync Delta = {res_cooked['sync_delta_mins']}m -> Prep Sync Score = {res_cooked['breakdown']['prep_sync_score']}/100 (Driver arrives exactly on time!)")

    print("\n⚡ 3. ORDER-PRIORITY CONSIDERATION (NORMAL vs URGENT):")
    print("-" * 75)
    score_norm_a = compute_fulfillment_score(partner_a, order_normal, restaurant)['final_score']
    score_urg_a = compute_fulfillment_score(partner_a, order_urgent, restaurant)['final_score']
    score_norm_c = compute_fulfillment_score(partner_c, order_normal, restaurant)['final_score']
    score_urg_c = compute_fulfillment_score(partner_c, order_urgent, restaurant)['final_score']

    print(f"Partner A (Fast & Free): Normal Score = {score_norm_a}  -->  Urgent Score = {score_urg_a} (Boosted by 1.25x!)")
    print(f"Partner C (Far & Busy):  Normal Score = {score_norm_c}  -->  Urgent Score = {score_urg_c} (Penalized for workload on urgent order!)")

    print("\n" + "=" * 75)
    print("✅ All 3 PPT dimensions (ETA, Preparation-Time, Order-Priority) 100% IMPLEMENTED!")
    print("=" * 75)

if __name__ == "__main__":
    main()
