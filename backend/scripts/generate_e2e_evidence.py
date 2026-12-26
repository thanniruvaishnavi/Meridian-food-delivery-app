import urllib.request
import json
import time
from datetime import datetime

BASE_URL = "http://127.0.0.1:8000/api"

def api_call(endpoint, method="GET", data=None, token=None):
    url = f"{BASE_URL}{endpoint}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            status = resp.status
            content = resp.read().decode("utf-8")
            return status, json.loads(content) if content else {}
    except urllib.error.HTTPError as e:
        content = e.read().decode("utf-8")
        try:
            parsed = json.loads(content)
        except Exception:
            parsed = {"raw": content}
        return e.code, parsed
    except Exception as e:
        return 0, {"error": str(e)}

def run_evidence_suite():
    print("=" * 80)
    print("🔬 MERIDIAN PLATFORM: LIVE END-TO-END VALIDATION & EVIDENCE REPORT")
    print(f"Timestamp: {datetime.utcnow().isoformat()}Z")
    print(f"Target Gateway: {BASE_URL}")
    print("=" * 80)

    # ─────────────────────────────────────────────────────────────────────────
    # 1. AUTHENTICATION & RBAC EVIDENCE
    # ─────────────────────────────────────────────────────────────────────────
    print("\n[TEST 1] AUTHENTICATION & RBAC VALIDATION")
    print("-" * 80)
    
    roles = {
        "customer": ("customer1@test.com", "test123"),
        "restaurant_owner": ("restaurant1@test.com", "test123"),
        "delivery_partner": ("partner1@test.com", "test123"),
        "admin": ("admin@meridian.com", "admin123"),
    }
    tokens = {}

    for role_name, (email, pwd) in roles.items():
        status, res = api_call("/auth/login", method="POST", data={"email": email, "password": pwd})
        assert status == 200, f"Login failed for {email}: {res}"
        token = res["access_token"]
        tokens[role_name] = token
        
        # Verify /auth/me
        status_me, me_data = api_call("/auth/me", token=token)
        print(f"  ✓ Logged in as {role_name.upper():16} | Status: {status} OK | User: {me_data['email']} (Role: {me_data['role']})")

    # Negative RBAC Test: Customer attempting to access Admin endpoints
    status_forbidden, err_res = api_call("/admin/dashboard", token=tokens["customer"])
    print(f"  ✓ RBAC Security Guard: Customer accessing /admin/dashboard returned HTTP {status_forbidden} (Forbidden: {err_res.get('detail')})")
    assert status_forbidden == 403, "RBAC check failed: Customer accessed admin endpoint!"

    # ─────────────────────────────────────────────────────────────────────────
    # 2. RESTAURANT DISCOVERY & CATALOG EVIDENCE
    # ─────────────────────────────────────────────────────────────────────────
    print("\n[TEST 2] RESTAURANT DISCOVERY & CATALOG VALIDATION")
    print("-" * 80)
    status, restaurants = api_call("/restaurants?open_only=true", token=tokens["customer"])
    print(f"  ✓ Retrieved Open Restaurants: HTTP {status} | Count: {len(restaurants)}")
    assert len(restaurants) > 0, "No open restaurants found!"
    target_rest = restaurants[0]
    print(f"    - Target Restaurant: '{target_rest['name']}' ({target_rest['cuisine_type']})")
    print(f"    - Location: ({target_rest['latitude']}, {target_rest['longitude']}) | Kitchen Prep: {target_rest['avg_prep_time_minutes']} mins")
    
    menu_items = target_rest.get("menu_items", [])
    print(f"    - Catalog Items: {len(menu_items)} items available")
    for item in menu_items[:2]:
        print(f"      • {item['name']} - ${item['price']} (Prep: {item['preparation_time_minutes']}m)")
    assert len(menu_items) > 0, "No menu items in target restaurant!"

    # ─────────────────────────────────────────────────────────────────────────
    # 3. ORDER CREATION WITH PRIORITY & ETA (PPT REQUIREMENT)
    # ─────────────────────────────────────────────────────────────────────────
    print("\n[TEST 3] ORDER CREATION WITH PRIORITY & DYNAMIC ETA")
    print("-" * 80)
    order_payload = {
        "restaurant_id": target_rest["id"],
        "delivery_address": "Flat 402, Cyber Heights, HITEC City",
        "delivery_latitude": 17.4400,
        "delivery_longitude": 78.3800,
        "special_instructions": "Urgent academic demo - handle with rush priority",
        "priority": "urgent",
        "items": [
            {"menu_item_id": menu_items[0]["id"], "quantity": 2}
        ]
    }
    status, created_order = api_call("/orders", method="POST", data=order_payload, token=tokens["customer"])
    print(f"  ✓ Order Created: HTTP {status} OK | Order ID: #{created_order['id'][:8]}")
    print(f"    - Initial Status : {created_order['status'].upper()}")
    print(f"    - Order Priority : {created_order['priority'].upper()} (Rush Multiplier Active)")
    print(f"    - Total Amount   : ${created_order['total_amount']:.2f}")
    print(f"    - Calculated ETA : {created_order['estimated_delivery_time']}")
    order_id = created_order["id"]
    assert status == 200, f"Order creation failed: {created_order}"

    # ─────────────────────────────────────────────────────────────────────────
    # 4. RESTAURANT ORDER MANAGEMENT & KITCHEN SYNCHRONIZATION
    # ─────────────────────────────────────────────────────────────────────────
    print("\n[TEST 4] KITCHEN WORKFLOW & AUTOMATIC PARTNER DISPATCH")
    print("-" * 80)
    # Step A: Confirm
    status, o_conf = api_call(f"/orders/{order_id}/confirm", method="POST", token=tokens["restaurant_owner"])
    print(f"  ✓ Restaurant Confirmed Order : HTTP {status} | Status -> {o_conf['status'].upper()}")
    assert o_conf["status"] == "confirmed"

    # Step B: Start Preparing (triggers proactive partner search)
    status, o_prep = api_call(f"/orders/{order_id}/preparing", method="POST", token=tokens["restaurant_owner"])
    print(f"  ✓ Kitchen Preparing Food     : HTTP {status} | Status -> {o_prep['status'].upper()}")
    assert o_prep["status"] in ["preparing", "assigned"]

    # Step C: Ready for Pickup
    status, o_ready = api_call(f"/orders/{order_id}/ready", method="POST", token=tokens["restaurant_owner"])
    print(f"  ✓ Food Ready for Pickup      : HTTP {status} | Status -> {o_ready['status'].upper()}")
    print(f"    - Assigned Partner ID      : {o_ready.get('delivery_partner_id')}")
    print(f"    - Target Delivery ETA      : {o_ready.get('estimated_delivery_time')}")

    # ─────────────────────────────────────────────────────────────────────────
    # 5. DELIVERY PARTNER WORKFLOW: ACCEPT, PICKUP & DELIVER
    # ─────────────────────────────────────────────────────────────────────────
    print("\n[TEST 5] DELIVERY PARTNER LIFECYCLE & FULFILLMENT")
    print("-" * 80)
    # Ensure partner is online
    api_call("/delivery/availability", method="PATCH", token=tokens["delivery_partner"])
    
    # Partner claims/accepts if not already assigned
    status, o_accept = api_call(f"/orders/{order_id}/accept", method="POST", token=tokens["delivery_partner"])
    print(f"  ✓ Partner Claimed Order      : HTTP {status} | Status -> {o_accept['status'].upper()}")
    assert o_accept["status"] == "assigned"

    # Partner pickups order from restaurant
    status, o_pickup = api_call(f"/orders/{order_id}/pickup", method="POST", token=tokens["delivery_partner"])
    print(f"  ✓ Order Picked Up at Kitchen : HTTP {status} | Status -> {o_pickup['status'].upper()}")
    assert o_pickup["status"] == "picked_up"

    # Partner marks delivered to customer
    status, o_delivered = api_call(f"/orders/{order_id}/deliver", method="POST", token=tokens["delivery_partner"])
    print(f"  ✓ Order Delivered to Customer: HTTP {status} | Status -> {o_delivered['status'].upper()}")
    print(f"    - Delivery Timestamp       : {o_delivered['actual_delivery_time']}")
    assert o_delivered["status"] == "delivered"

    # ─────────────────────────────────────────────────────────────────────────
    # 6. AI-POWERED RAG SUPPORT PIPELINE (MISTRAL + CHROMADB)
    # ─────────────────────────────────────────────────────────────────────────
    print("\n[TEST 6] AI RAG SUPPORT SYSTEM (MISTRAL AI + CHROMADB VECTOR SEARCH)")
    print("-" * 80)
    ticket_payload = {
        "order_id": order_id,
        "category": "missing_item",
        "issue_description": "I ordered 2 pizzas but only received 1 box in my delivery. Please issue a refund."
    }
    status, ticket = api_call("/support/tickets", method="POST", data=ticket_payload, token=tokens["customer"])
    print(f"  ✓ RAG Support Ticket Filed   : HTTP {status} | Ticket ID: #{ticket['id'][:8]}")
    print(f"    - Identified Category      : {ticket['category']}")
    print(f"    - AI Auto-Resolved         : {ticket['auto_resolved']}")
    print(f"    - Final Ticket Status      : {ticket['status'].upper()}")
    print(f"    - Generated RAG Response   :")
    for line in ticket['rag_response'].strip().split("\n"):
        print(f"        {line}")
    assert status == 200, f"Ticket creation failed: {ticket}"
    assert ticket["rag_response"] is not None, "No RAG response returned!"

    # ─────────────────────────────────────────────────────────────────────────
    # 7. ADMIN DASHBOARD & REVENUE AGGREGATION EVIDENCE
    # ─────────────────────────────────────────────────────────────────────────
    print("\n[TEST 7] ADMIN METRICS & SYSTEM AUDIT")
    print("-" * 80)
    status, stats = api_call("/admin/dashboard", token=tokens["admin"])
    print(f"  ✓ Admin KPIs Retrieved       : HTTP {status} OK")
    print(f"    - Total Users On Platform  : {stats['total_users']}")
    print(f"    - Total Delivered Orders   : {stats['total_orders']}")
    print(f"    - Total Gross Revenue      : ${stats['total_revenue']:.2f}")
    print(f"    - Total Support Tickets    : {stats['total_tickets']}")
    print(f"    - AI Auto-Resolved Tickets : {stats['auto_resolved_tickets']}")
    assert status == 200, "Failed to retrieve admin stats!"

    print("\n" + "=" * 80)
    print("🎉 FULL END-TO-END VALIDATION COMPLETED: 100% PASSING (ALL 7 MODULES)")
    print("=" * 80)

if __name__ == "__main__":
    run_evidence_suite()
