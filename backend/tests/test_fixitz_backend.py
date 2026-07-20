"""FixitZ backend API tests - covers all critical flows from the review request."""
import os
import uuid
import pytest
import requests
from tests.conftest import BASE_URL, bearer, ADMIN_EMAIL, ADMIN_PASSWORD


# ---------- auth ----------
class TestAuth:
    def test_register_requires_name_and_phone(self, api_client):
        # missing phone
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": f"noPhone_{uuid.uuid4().hex[:6]}@example.com",
            "password": "Passw0rd!",
            "name": "No Phone",
        })
        assert r.status_code == 422, f"expected 422 got {r.status_code}: {r.text}"

    def test_register_missing_name_fails(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": f"noName_{uuid.uuid4().hex[:6]}@example.com",
            "password": "Passw0rd!",
            "phone": "+91-9800000000",
        })
        assert r.status_code == 422

    def test_register_success_returns_token_and_user(self, api_client):
        email = f"reg_{uuid.uuid4().hex[:8]}@example.com"
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Passw0rd!", "name": "TEST Reg", "phone": "+91-9812345678",
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert "access_token" in data and isinstance(data["access_token"], str)
        assert data["user"]["email"] == email
        assert data["user"]["role"] == "user"
        assert data["user"]["phone"] == "+91-9812345678"

    def test_admin_login_success(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL, "password": ADMIN_PASSWORD
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["user"]["role"] == "admin"
        assert "access_token" in data

    def test_login_invalid(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL, "password": "wrongpass"
        })
        assert r.status_code == 401


# ---------- public catalog endpoints (banners, faqs, reviews, site-config) ----------
class TestPublicContent:
    def test_banners(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/banners")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 1
        for b in data:
            assert "title" in b and "cta_link" in b and "gradient" in b

    def test_faqs(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/faqs")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 3
        assert all("question" in f and "answer" in f for f in data)

    def test_reviews_indian(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/reviews")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 3
        names = [d["name"] for d in data]
        assert any("Rahul" in n or "Priya" in n or "Amit" in n for n in names)

    def test_site_config(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/site-config")
        assert r.status_code == 200
        d = r.json()
        for k in ("phone", "email", "whatsapp", "address", "hero_tagline"):
            assert k in d, f"missing key {k}"


# ---------- site config update (admin) ----------
class TestSiteConfigAdmin:
    def test_admin_can_update_site_config(self, api_client, admin_token):
        new_phone = f"+91-98{uuid.uuid4().hex[:8]}"
        payload = {
            "phone": new_phone,
            "email": "support@fixitz.in",
            "whatsapp": "+919000000000",
            "address": "Gandhi Nagar, Jammu, J&K",
            "hero_tagline": "Repair Your Mobile at Home in 30 Minutes",
            "referral_reward": 100,
        }
        r = api_client.put(f"{BASE_URL}/api/site-config", json=payload, headers=bearer(admin_token))
        assert r.status_code == 200, r.text
        # verify persistence via GET
        r2 = api_client.get(f"{BASE_URL}/api/site-config")
        assert r2.status_code == 200
        assert r2.json()["phone"] == new_phone


# ---------- banner/faq/review CRUD (admin) ----------
class TestAdminContentCRUD:
    def test_admin_banner_crud(self, api_client, admin_token):
        payload = {"title": f"TEST Banner {uuid.uuid4().hex[:6]}", "subtitle": "sub",
                   "image": "https://x/y.jpg", "cta_text": "Go", "cta_link": "/shop",
                   "gradient": "from-orange to-yellow", "order": 99, "active": True}
        r = api_client.post(f"{BASE_URL}/api/banners", json=payload, headers=bearer(admin_token))
        assert r.status_code == 200, r.text
        b = r.json()
        assert b["title"] == payload["title"] and b["cta_text"] == "Go"
        # DELETE
        r2 = api_client.delete(f"{BASE_URL}/api/banners/{b['id']}", headers=bearer(admin_token))
        assert r2.status_code == 200
        # verify gone
        r3 = api_client.get(f"{BASE_URL}/api/banners")
        assert all(x["id"] != b["id"] for x in r3.json())

    def test_admin_faq_crud(self, api_client, admin_token):
        payload = {"question": f"TEST Q {uuid.uuid4().hex[:6]}?", "answer": "A", "order": 100}
        r = api_client.post(f"{BASE_URL}/api/faqs", json=payload, headers=bearer(admin_token))
        assert r.status_code == 200, r.text
        f = r.json()
        r2 = api_client.delete(f"{BASE_URL}/api/faqs/{f['id']}", headers=bearer(admin_token))
        assert r2.status_code == 200

    def test_admin_review_crud(self, api_client, admin_token):
        payload = {"name": f"TEST Reviewer {uuid.uuid4().hex[:6]}", "rating": 5,
                   "text": "Great service!", "city": "Jammu"}
        r = api_client.post(f"{BASE_URL}/api/reviews", json=payload, headers=bearer(admin_token))
        assert r.status_code == 200, r.text
        rv = r.json()
        r2 = api_client.delete(f"{BASE_URL}/api/reviews/{rv['id']}", headers=bearer(admin_token))
        assert r2.status_code == 200


# ---------- orders: repair flow with enrichment ----------
class TestRepairOrderEnrichment:
    def test_repair_order_creation_and_admin_enrichment(self, api_client, user_token, user_auth, admin_token, tech_token, tech_auth):
        # 1. create address as user
        addr_payload = {"label": "Home", "line1": "TEST 12 Main Rd", "city": "Jammu",
                        "state": "J&K", "pincode": "180004", "phone": "+91-9800000000"}
        r = api_client.post(f"{BASE_URL}/api/addresses", json=addr_payload, headers=bearer(user_token))
        assert r.status_code == 200, r.text
        address = r.json()
        assert address["line1"] == "TEST 12 Main Rd"

        # 2. create a repair order
        order_payload = {
            "type": "repair",
            "items": [{"brand_id": "b1", "model_name": "iPhone 12", "issue_name": "Screen Replacement", "price": 1499, "quantity": 1}],
            "address_id": address["id"],
            "preferred_slot": "Today 2:00-3:00 PM",
            "payment_method": "cod_advance",
        }
        r = api_client.post(f"{BASE_URL}/api/orders", json=order_payload, headers=bearer(user_token))
        assert r.status_code == 200, r.text
        order = r.json()
        oid = order["id"]
        assert order["payment_method"] == "cod_advance"
        assert order["advance_paid"] == 100

        # 3. admin GET /api/orders — expect enrichment
        r = api_client.get(f"{BASE_URL}/api/orders", headers=bearer(admin_token))
        assert r.status_code == 200
        admin_orders = r.json()
        target = next((o for o in admin_orders if o["id"] == oid), None)
        assert target is not None, "admin cannot see the created order"
        assert target.get("customer_name") == user_auth["auth"]["user"]["name"], f"missing customer_name: {target}"
        assert target.get("customer_phone") == "+91-9800000000"
        assert target.get("address"), "address not enriched"
        assert target["address"]["line1"] == "TEST 12 Main Rd"
        assert "payment_method" in target

        # 4. admin PATCH: assign technician + status + slot
        tech_id = tech_auth["user"]["id"]
        patch = {"status": "assigned", "technician_id": tech_id, "assigned_slot": "Today 3:00-4:00 PM"}
        r = api_client.patch(f"{BASE_URL}/api/orders/{oid}", json=patch, headers=bearer(admin_token))
        assert r.status_code == 200, r.text
        updated = r.json()
        assert updated["technician_id"] == tech_id
        assert updated["status"] == "assigned"
        assert updated["assigned_slot"] == "Today 3:00-4:00 PM"

        # 5. notification for user
        r = api_client.get(f"{BASE_URL}/api/notifications", headers=bearer(user_token))
        assert r.status_code == 200
        assert any(oid[:8] in (n.get("body") or "") for n in r.json())

        # 6. technician GET /api/orders — enriched
        r = api_client.get(f"{BASE_URL}/api/orders", headers=bearer(tech_token))
        assert r.status_code == 200
        tech_orders = r.json()
        target = next((o for o in tech_orders if o["id"] == oid), None)
        assert target is not None, "tech cannot see assigned order"
        assert target.get("customer_name")
        assert target.get("customer_phone") == "+91-9800000000"
        assert target.get("address", {}).get("line1") == "TEST 12 Main Rd"


# ---------- coupon apply ----------
class TestCoupon:
    def test_apply_welcome50(self, api_client, user_token):
        r = api_client.post(f"{BASE_URL}/api/coupons/apply?code=WELCOME50&amount=2000",
                            headers=bearer(user_token))
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["discount"] > 0
        assert d["coupon"]["code"] == "WELCOME50"

    def test_apply_invalid(self, api_client, user_token):
        r = api_client.post(f"{BASE_URL}/api/coupons/apply?code=NOPE_XYZ&amount=2000",
                            headers=bearer(user_token))
        assert r.status_code == 404


# ---------- shop cart flow ----------
class TestShopFlow:
    def test_add_to_cart_then_checkout(self, api_client, user_token, user_auth):
        r = api_client.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        products = r.json()
        assert len(products) > 0
        p = products[0]

        # add
        r = api_client.post(f"{BASE_URL}/api/cart/add",
                            json={"product_id": p["id"], "quantity": 2},
                            headers=bearer(user_token))
        assert r.status_code == 200

        # create address
        r = api_client.post(f"{BASE_URL}/api/addresses", json={
            "label": "Home", "line1": "TEST 5 shop rd", "city": "Jammu",
            "state": "J&K", "pincode": "180004", "phone": "+91-9800000000"
        }, headers=bearer(user_token))
        addr = r.json()

        # place shop order with coupon
        order_payload = {
            "type": "shop",
            "items": [{"product_id": p["id"], "name": p["name"], "price": p["price"], "quantity": 2, "image": ""}],
            "address_id": addr["id"],
            "payment_method": "prepaid",
            "coupon_code": "WELCOME50",
        }
        r = api_client.post(f"{BASE_URL}/api/orders", json=order_payload, headers=bearer(user_token))
        assert r.status_code == 200, r.text
        o = r.json()
        assert o["type"] == "shop"
        assert o["total"] >= 0
        assert o["subtotal"] == p["price"] * 2


# ---------- wallet ----------
class TestWallet:
    def test_topup_and_wallet_reflects(self, api_client, user_token):
        r = api_client.post(f"{BASE_URL}/api/wallet/topup", json={"amount": 250},
                            headers=bearer(user_token))
        assert r.status_code == 200, r.text
        bal_after = r.json()["balance"]
        assert bal_after >= 250

        r2 = api_client.get(f"{BASE_URL}/api/wallet", headers=bearer(user_token))
        assert r2.status_code == 200
        d = r2.json()
        assert d["balance"] == bal_after
        assert any(t["reason"] == "Wallet top-up" for t in d["transactions"])


# ---------- admin referrals ----------
class TestAdminReferrals:
    def test_referral_signup_then_admin_reward(self, api_client, admin_token, admin_auth):
        # get admin's referral code
        admin_user = admin_auth["user"]
        code = admin_user["referral_code"]
        # register a new user with that referral code
        email = f"reftest_{uuid.uuid4().hex[:8]}@example.com"
        r = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Passw0rd!",
            "name": "TEST Referred", "phone": "+91-9900000000",
            "referral_code": code,
        })
        assert r.status_code == 200

        # admin lists referrals
        r = api_client.get(f"{BASE_URL}/api/admin/referrals", headers=bearer(admin_token))
        assert r.status_code == 200
        refs = r.json()
        assert any(x.get("referred") == email for x in refs), f"referral not resolved: {refs[:2]}"
        target = next(x for x in refs if x.get("referred") == email)
        assert target["referrer"] == admin_user["email"]

        # reward
        bal_before = None
        # snapshot admin wallet (need admin token used as user)
        rw = api_client.get(f"{BASE_URL}/api/wallet", headers=bearer(admin_token))
        assert rw.status_code == 200
        bal_before = rw.json()["balance"]

        r2 = api_client.post(f"{BASE_URL}/api/admin/referrals/{target['id']}/reward",
                             json={"amount": 150},
                             headers=bearer(admin_token))
        assert r2.status_code == 200, r2.text

        rw2 = api_client.get(f"{BASE_URL}/api/wallet", headers=bearer(admin_token))
        assert rw2.json()["balance"] == bal_before + 150


# ---------- admin stats ----------
class TestAdminStats:
    def test_admin_stats(self, api_client, admin_token):
        r = api_client.get(f"{BASE_URL}/api/admin/stats", headers=bearer(admin_token))
        assert r.status_code == 200
        d = r.json()
        for k in ("total_orders", "completed", "pending", "users", "technicians", "revenue"):
            assert k in d


# ---------- seed idempotency ----------
class TestSeed:
    def test_seed_idempotent(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/seed")
        assert r.status_code == 200
        d = r.json()
        assert d["ok"] is True
        assert "coralreaf.live.in@gmail.com" in d["admins"]
