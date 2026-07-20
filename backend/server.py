"""FixitZ backend — mobile repair marketplace for Jammu, India.

Single-file FastAPI service. All routes are prefixed with /api and use
JWT-based auth. Documents use string UUIDs as `id` (no ObjectId) to keep
JSON serialization simple.
"""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Optional, Literal
import os
import uuid
import hmac
import hashlib
import logging

import jwt
import bcrypt
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Header, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field, ConfigDict


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = os.environ.get("JWT_ALG", "HS256")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="FixitZ API")
api = APIRouter(prefix="/api")

log = logging.getLogger("fixitz")
logging.basicConfig(level=logging.INFO)


# ---------- utils ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return uuid.uuid4().hex


def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_token(user: dict) -> str:
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "role": user["role"],
        "exp": datetime.now(timezone.utc) + timedelta(days=30),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing bearer token")
    token = authorization.split(" ", 1)[1]
    try:
        claims = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token")
    user = await db.users.find_one({"id": claims["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


def require_roles(*roles: str):
    async def dep(user: dict = Depends(current_user)):
        if user["role"] not in roles:
            raise HTTPException(403, "Forbidden")
        return user
    return dep


# ---------- models (pydantic) ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    name: str = Field(min_length=1)
    phone: str = Field(min_length=6)
    referral_code: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class GoogleIn(BaseModel):
    email: EmailStr
    name: Optional[str] = None
    google_sub: str


class UpdateProfileIn(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None


class BrandIn(BaseModel):
    name: str
    logo: Optional[str] = None  # base64 or url
    order: int = 0


class ModelIn(BaseModel):
    brand_id: str
    name: str
    image: Optional[str] = None


class IssueIn(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    base_price: int = 1499


class ProductIn(BaseModel):
    name: str
    category: str
    price: int
    mrp: Optional[int] = None
    description: Optional[str] = None
    images: List[str] = Field(default_factory=list)
    stock: int = 10


class AddressIn(BaseModel):
    label: str = "Home"
    line1: str
    line2: Optional[str] = None
    city: str = "Jammu"
    state: str = "J&K"
    pincode: str
    phone: str


class CartItemIn(BaseModel):
    product_id: str
    quantity: int = 1


class CouponIn(BaseModel):
    code: str
    discount_type: Literal["flat", "percent"]
    value: int
    max_discount: Optional[int] = None
    min_order: int = 0
    expires_at: Optional[str] = None
    active: bool = True


class OrderCreateIn(BaseModel):
    type: Literal["repair", "shop"]
    items: List[dict] = Field(default_factory=list)
    # For repair: [{brand_id, model_id, model_name, issue_id, issue_name, price}]
    # For shop:   [{product_id, name, price, quantity, image}]
    address_id: Optional[str] = None
    preferred_slot: Optional[str] = None  # e.g., "Today 2:00-3:00 PM"
    payment_method: Literal["prepaid", "cod_advance"] = "prepaid"
    coupon_code: Optional[str] = None
    use_wallet: bool = False
    notes: Optional[str] = None


class OrderUpdateIn(BaseModel):
    status: Optional[Literal["pending", "assigned", "in_progress", "completed", "cancelled"]] = None
    technician_id: Optional[str] = None
    assigned_slot: Optional[str] = None


class ChatMessageIn(BaseModel):
    session_id: Optional[str] = None
    text: str


class WalletTopupIn(BaseModel):
    amount: int


# ---------- helpers ----------
async def build_user_public(user_id: str) -> dict:
    u = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return u


def gen_referral_code(email: str) -> str:
    return "FIX" + email.split("@")[0][:4].upper() + uuid.uuid4().hex[:4].upper()


# ---------- auth ----------
@api.post("/auth/register")
async def register(body: RegisterIn):
    if await db.users.find_one({"email": body.email.lower()}):
        raise HTTPException(409, "Email already registered")
    uid = new_id()
    user = {
        "id": uid,
        "email": body.email.lower(),
        "password_hash": hash_pw(body.password),
        "name": body.name or body.email.split("@")[0],
        "phone": body.phone,
        "role": "user",
        "auth_provider": "local",
        "referral_code": gen_referral_code(body.email),
        "wallet_balance": 0,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user)

    # Handle referrer bonus tracking
    if body.referral_code:
        referrer = await db.users.find_one({"referral_code": body.referral_code})
        if referrer:
            await db.referrals.insert_one({
                "id": new_id(),
                "referrer_id": referrer["id"],
                "referred_id": uid,
                "status": "signed_up",
                "reward_given": False,
                "created_at": now_iso(),
            })

    token = make_token(user)
    return {"access_token": token, "user": await build_user_public(uid)}


@api.post("/auth/login")
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not user.get("password_hash") or not verify_pw(body.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    token = make_token(user)
    return {"access_token": token, "user": await build_user_public(user["id"])}


@api.post("/auth/google")
async def google_login(body: GoogleIn):
    """Emergent-managed Google login endpoint.

    Client is expected to have obtained the Google identity via the
    Emergent auth flow and hand over the verified email + sub. In this
    build we trust the payload from the frontend proxy — for a hardened
    deployment this endpoint should validate the OIDC token upstream.
    """
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user:
        uid = new_id()
        user = {
            "id": uid,
            "email": email,
            "password_hash": None,
            "name": body.name or email.split("@")[0],
            "phone": None,
            "role": "user",
            "auth_provider": "google",
            "google_sub": body.google_sub,
            "referral_code": gen_referral_code(email),
            "wallet_balance": 0,
            "created_at": now_iso(),
        }
        await db.users.insert_one(user)
    token = make_token(user)
    return {"access_token": token, "user": await build_user_public(user["id"])}


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return user


@api.patch("/auth/me")
async def update_me(body: UpdateProfileIn, user=Depends(current_user)):
    upd = {k: v for k, v in body.model_dump().items() if v is not None}
    if upd:
        await db.users.update_one({"id": user["id"]}, {"$set": upd})
    return await build_user_public(user["id"])


# ---------- catalog: brands / models / issues / products ----------
@api.get("/brands")
async def list_brands():
    docs = await db.brands.find({}, {"_id": 0}).sort("order", 1).to_list(500)
    return docs


@api.post("/brands")
async def create_brand(body: BrandIn, admin=Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_iso()}
    await db.brands.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/brands/{brand_id}")
async def update_brand(brand_id: str, body: BrandIn, admin=Depends(require_roles("admin"))):
    await db.brands.update_one({"id": brand_id}, {"$set": body.model_dump()})
    return await db.brands.find_one({"id": brand_id}, {"_id": 0})


@api.delete("/brands/{brand_id}")
async def delete_brand(brand_id: str, admin=Depends(require_roles("admin"))):
    await db.brands.delete_one({"id": brand_id})
    await db.models.delete_many({"brand_id": brand_id})
    return {"ok": True}


@api.get("/models")
async def list_models(brand_id: Optional[str] = None, q: Optional[str] = None):
    query = {}
    if brand_id:
        query["brand_id"] = brand_id
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    docs = await db.models.find(query, {"_id": 0}).limit(500).to_list(500)
    return docs


@api.post("/models")
async def create_model(body: ModelIn, admin=Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_iso()}
    await db.models.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/models/{model_id}")
async def update_model(model_id: str, body: ModelIn, admin=Depends(require_roles("admin"))):
    await db.models.update_one({"id": model_id}, {"$set": body.model_dump()})
    return await db.models.find_one({"id": model_id}, {"_id": 0})


@api.delete("/models/{model_id}")
async def delete_model(model_id: str, admin=Depends(require_roles("admin"))):
    await db.models.delete_one({"id": model_id})
    return {"ok": True}


@api.get("/issues")
async def list_issues():
    docs = await db.issues.find({}, {"_id": 0}).to_list(200)
    return docs


@api.post("/issues")
async def create_issue(body: IssueIn, admin=Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_iso()}
    await db.issues.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/issues/{issue_id}")
async def update_issue(issue_id: str, body: IssueIn, admin=Depends(require_roles("admin"))):
    await db.issues.update_one({"id": issue_id}, {"$set": body.model_dump()})
    return await db.issues.find_one({"id": issue_id}, {"_id": 0})


@api.delete("/issues/{issue_id}")
async def delete_issue(issue_id: str, admin=Depends(require_roles("admin"))):
    await db.issues.delete_one({"id": issue_id})
    return {"ok": True}


@api.get("/products")
async def list_products(category: Optional[str] = None, q: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    docs = await db.products.find(query, {"_id": 0}).to_list(500)
    return docs


@api.get("/products/{pid}")
async def get_product(pid: str):
    doc = await db.products.find_one({"id": pid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    return doc


@api.post("/products")
async def create_product(body: ProductIn, admin=Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_iso()}
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/products/{pid}")
async def update_product(pid: str, body: ProductIn, admin=Depends(require_roles("admin"))):
    await db.products.update_one({"id": pid}, {"$set": body.model_dump()})
    return await db.products.find_one({"id": pid}, {"_id": 0})


@api.delete("/products/{pid}")
async def delete_product(pid: str, admin=Depends(require_roles("admin"))):
    await db.products.delete_one({"id": pid})
    return {"ok": True}


# ---------- addresses ----------
@api.get("/addresses")
async def list_addresses(user=Depends(current_user)):
    docs = await db.addresses.find({"user_id": user["id"]}, {"_id": 0}).to_list(50)
    return docs


@api.post("/addresses")
async def create_address(body: AddressIn, user=Depends(current_user)):
    doc = {"id": new_id(), "user_id": user["id"], **body.model_dump(), "created_at": now_iso()}
    await db.addresses.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.delete("/addresses/{aid}")
async def delete_address(aid: str, user=Depends(current_user)):
    await db.addresses.delete_one({"id": aid, "user_id": user["id"]})
    return {"ok": True}


# ---------- wishlist ----------
@api.get("/wishlist")
async def get_wishlist(user=Depends(current_user)):
    wl = await db.wishlists.find_one({"user_id": user["id"]}, {"_id": 0}) or {"user_id": user["id"], "product_ids": []}
    products = []
    if wl.get("product_ids"):
        products = await db.products.find({"id": {"$in": wl["product_ids"]}}, {"_id": 0}).to_list(200)
    return {"product_ids": wl.get("product_ids", []), "products": products}


@api.post("/wishlist/toggle/{pid}")
async def toggle_wishlist(pid: str, user=Depends(current_user)):
    wl = await db.wishlists.find_one({"user_id": user["id"]}) or {"user_id": user["id"], "product_ids": []}
    ids = wl.get("product_ids", [])
    if pid in ids:
        ids.remove(pid)
    else:
        ids.append(pid)
    await db.wishlists.update_one({"user_id": user["id"]}, {"$set": {"product_ids": ids}}, upsert=True)
    return {"product_ids": ids}


# ---------- cart ----------
@api.get("/cart")
async def get_cart(user=Depends(current_user)):
    cart = await db.carts.find_one({"user_id": user["id"]}, {"_id": 0}) or {"user_id": user["id"], "items": []}
    return cart


@api.post("/cart/add")
async def cart_add(body: CartItemIn, user=Depends(current_user)):
    cart = await db.carts.find_one({"user_id": user["id"]}) or {"user_id": user["id"], "items": []}
    items = cart.get("items", [])
    for it in items:
        if it["product_id"] == body.product_id:
            it["quantity"] += body.quantity
            break
    else:
        items.append({"product_id": body.product_id, "quantity": body.quantity})
    await db.carts.update_one({"user_id": user["id"]}, {"$set": {"items": items}}, upsert=True)
    return {"items": items}


@api.post("/cart/remove/{pid}")
async def cart_remove(pid: str, user=Depends(current_user)):
    cart = await db.carts.find_one({"user_id": user["id"]}) or {"user_id": user["id"], "items": []}
    items = [i for i in cart.get("items", []) if i["product_id"] != pid]
    await db.carts.update_one({"user_id": user["id"]}, {"$set": {"items": items}}, upsert=True)
    return {"items": items}


@api.post("/cart/clear")
async def cart_clear(user=Depends(current_user)):
    await db.carts.update_one({"user_id": user["id"]}, {"$set": {"items": []}}, upsert=True)
    return {"items": []}


# ---------- coupons ----------
@api.get("/coupons")
async def list_coupons(user=Depends(current_user)):
    # regular users see only active
    if user["role"] == "admin":
        docs = await db.coupons.find({}, {"_id": 0}).to_list(200)
    else:
        docs = await db.coupons.find({"active": True}, {"_id": 0}).to_list(200)
    return docs


@api.post("/coupons")
async def create_coupon(body: CouponIn, admin=Depends(require_roles("admin"))):
    body_d = body.model_dump()
    body_d["code"] = body_d["code"].upper()
    if await db.coupons.find_one({"code": body_d["code"]}):
        raise HTTPException(409, "Coupon code exists")
    doc = {"id": new_id(), **body_d, "created_at": now_iso()}
    await db.coupons.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.delete("/coupons/{cid}")
async def delete_coupon(cid: str, admin=Depends(require_roles("admin"))):
    await db.coupons.delete_one({"id": cid})
    return {"ok": True}


@api.post("/coupons/apply")
async def apply_coupon(code: str, amount: int, user=Depends(current_user)):
    c = await db.coupons.find_one({"code": code.upper(), "active": True}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Invalid coupon")
    if amount < c.get("min_order", 0):
        raise HTTPException(400, f"Min order ₹{c['min_order']}")
    if c["discount_type"] == "flat":
        discount = c["value"]
    else:
        discount = int(amount * c["value"] / 100)
        if c.get("max_discount"):
            discount = min(discount, c["max_discount"])
    return {"coupon": c, "discount": min(discount, amount)}


# ---------- orders ----------
@api.post("/orders")
async def create_order(body: OrderCreateIn, user=Depends(current_user)):
    subtotal = sum(int(it.get("price", 0)) * int(it.get("quantity", 1)) for it in body.items)
    discount = 0
    coupon = None
    if body.coupon_code:
        try:
            r = await apply_coupon(body.coupon_code, subtotal, user)
            discount = r["discount"]
            coupon = r["coupon"]["code"]
        except HTTPException:
            pass
    wallet_used = 0
    if body.use_wallet:
        u = await db.users.find_one({"id": user["id"]})
        wallet_used = min(u.get("wallet_balance", 0), subtotal - discount)
    total = subtotal - discount - wallet_used
    advance = 100 if body.payment_method == "cod_advance" else 0
    amount_paid_now = total if body.payment_method == "prepaid" else advance
    amount_due = 0 if body.payment_method == "prepaid" else max(total - advance, 0)

    oid = new_id()
    order = {
        "id": oid,
        "user_id": user["id"],
        "user_email": user["email"],
        "type": body.type,
        "items": body.items,
        "address_id": body.address_id,
        "preferred_slot": body.preferred_slot,
        "assigned_slot": None,
        "technician_id": None,
        "payment_method": body.payment_method,
        "coupon_code": coupon,
        "subtotal": subtotal,
        "discount": discount,
        "wallet_used": wallet_used,
        "total": total,
        "advance_paid": advance,
        "amount_paid_now": amount_paid_now,
        "amount_due": amount_due,
        "status": "pending",
        "notes": body.notes,
        "created_at": now_iso(),
    }
    await db.orders.insert_one(order)

    # deduct wallet
    if wallet_used:
        await db.users.update_one({"id": user["id"]}, {"$inc": {"wallet_balance": -wallet_used}})
        await db.wallet_txns.insert_one({
            "id": new_id(), "user_id": user["id"], "type": "debit",
            "amount": wallet_used, "reason": f"Used on order #{oid[:8]}",
            "created_at": now_iso(),
        })

    # notification
    await db.notifications.insert_one({
        "id": new_id(), "user_id": user["id"], "title": "Order placed",
        "body": f"Your {body.type} order #{oid[:8]} is confirmed.",
        "read": False, "created_at": now_iso(),
    })
    order.pop("_id", None)
    return order


async def _enrich_orders(docs: list) -> list:
    """Attach customer name/phone and full address for admin/tech views."""
    user_ids = {d["user_id"] for d in docs}
    addr_ids = {d.get("address_id") for d in docs if d.get("address_id")}
    users = {u["id"]: u async for u in db.users.find({"id": {"$in": list(user_ids)}}, {"_id": 0, "password_hash": 0})}
    addrs = {a["id"]: a async for a in db.addresses.find({"id": {"$in": list(addr_ids)}}, {"_id": 0})}
    for d in docs:
        u = users.get(d["user_id"], {})
        d["customer_name"] = u.get("name")
        d["customer_phone"] = u.get("phone")
        a = addrs.get(d.get("address_id"))
        if a:
            d["address"] = a
    return docs


@api.get("/orders")
async def list_orders(user=Depends(current_user)):
    if user["role"] == "admin":
        docs = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
        docs = await _enrich_orders(docs)
    elif user["role"] == "technician":
        docs = await db.orders.find({"technician_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
        docs = await _enrich_orders(docs)
    else:
        docs = await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api.get("/orders/{oid}")
async def get_order(oid: str, user=Depends(current_user)):
    doc = await db.orders.find_one({"id": oid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    if user["role"] == "user" and doc["user_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    if user["role"] == "technician" and doc.get("technician_id") != user["id"]:
        raise HTTPException(403, "Forbidden")
    if user["role"] in ("admin", "technician"):
        docs = await _enrich_orders([doc])
        return docs[0]
    return doc


@api.patch("/orders/{oid}")
async def update_order(oid: str, body: OrderUpdateIn, user=Depends(current_user)):
    if user["role"] not in ("admin", "technician"):
        raise HTTPException(403, "Forbidden")
    doc = await db.orders.find_one({"id": oid})
    if not doc:
        raise HTTPException(404, "Not found")
    if user["role"] == "technician" and doc.get("technician_id") != user["id"]:
        raise HTTPException(403, "Forbidden")
    upd = {k: v for k, v in body.model_dump().items() if v is not None}
    if upd:
        await db.orders.update_one({"id": oid}, {"$set": upd})
    # notification to user
    if upd:
        msg = "Your order was updated."
        if "status" in upd:
            msg = f"Order #{oid[:8]} status: {upd['status']}"
        if "assigned_slot" in upd:
            msg = f"Time slot set for order #{oid[:8]}: {upd['assigned_slot']}"
        if "technician_id" in upd:
            tech = await db.users.find_one({"id": upd["technician_id"]})
            msg = f"Technician {tech['name'] if tech else 'assigned'} for order #{oid[:8]}"
        await db.notifications.insert_one({
            "id": new_id(), "user_id": doc["user_id"], "title": "Order update",
            "body": msg, "read": False, "created_at": now_iso(),
        })
    # referral reward on first completed repair
    if upd.get("status") == "completed" and doc["type"] == "repair":
        ref = await db.referrals.find_one({"referred_id": doc["user_id"], "reward_given": False})
        if ref:
            # give referrer ₹100 wallet credit
            await db.users.update_one({"id": ref["referrer_id"]}, {"$inc": {"wallet_balance": 100}})
            await db.wallet_txns.insert_one({
                "id": new_id(), "user_id": ref["referrer_id"], "type": "credit",
                "amount": 100, "reason": "Referral reward",
                "created_at": now_iso(),
            })
            await db.referrals.update_one({"id": ref["id"]}, {"$set": {"status": "completed", "reward_given": True}})
            await db.notifications.insert_one({
                "id": new_id(), "user_id": ref["referrer_id"], "title": "Referral reward!",
                "body": "₹100 credited for a completed referral.",
                "read": False, "created_at": now_iso(),
            })

    return await db.orders.find_one({"id": oid}, {"_id": 0})


# ---------- wallet ----------
@api.get("/wallet")
async def wallet(user=Depends(current_user)):
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    txns = await db.wallet_txns.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return {"balance": u.get("wallet_balance", 0), "transactions": txns}


@api.post("/wallet/topup")
async def wallet_topup(body: WalletTopupIn, user=Depends(current_user)):
    """Mock top-up. In production this would gate on a verified Razorpay payment."""
    await db.users.update_one({"id": user["id"]}, {"$inc": {"wallet_balance": body.amount}})
    await db.wallet_txns.insert_one({
        "id": new_id(), "user_id": user["id"], "type": "credit",
        "amount": body.amount, "reason": "Wallet top-up",
        "created_at": now_iso(),
    })
    u = await db.users.find_one({"id": user["id"]})
    return {"balance": u.get("wallet_balance", 0)}


# ---------- referrals ----------
@api.get("/referrals")
async def my_referrals(user=Depends(current_user)):
    refs = await db.referrals.find({"referrer_id": user["id"]}, {"_id": 0}).to_list(500)
    rewards = sum(100 for r in refs if r.get("reward_given"))
    return {
        "code": user.get("referral_code"),
        "total_referrals": len(refs),
        "completed": sum(1 for r in refs if r.get("reward_given")),
        "rewards": rewards,
        "history": refs,
    }


# ---------- notifications ----------
@api.get("/notifications")
async def notifications(user=Depends(current_user)):
    docs = await db.notifications.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


@api.post("/notifications/read-all")
async def notifications_read(user=Depends(current_user)):
    await db.notifications.update_many({"user_id": user["id"]}, {"$set": {"read": True}})
    return {"ok": True}


# ---------- live chat ----------
@api.post("/chat/message")
async def chat_send(body: ChatMessageIn, user=Depends(current_user)):
    sid = body.session_id
    if not sid:
        sid = new_id()
        await db.chat_sessions.insert_one({
            "id": sid, "user_id": user["id"], "user_email": user["email"],
            "user_name": user.get("name", user["email"]),
            "status": "open", "created_at": now_iso(),
            "last_message_at": now_iso(),
        })
    else:
        existing = await db.chat_sessions.find_one({"id": sid})
        if not existing:
            raise HTTPException(404, "Session not found")
        if user["role"] == "user" and existing["user_id"] != user["id"]:
            raise HTTPException(403, "Forbidden")
        await db.chat_sessions.update_one({"id": sid}, {"$set": {"last_message_at": now_iso(), "status": "open"}})
    msg = {
        "id": new_id(),
        "session_id": sid,
        "sender_role": user["role"],
        "sender_id": user["id"],
        "sender_name": user.get("name", user["email"]),
        "text": body.text,
        "created_at": now_iso(),
    }
    await db.chat_messages.insert_one(msg)
    msg.pop("_id", None)
    return {"session_id": sid, "message": msg}


@api.get("/chat/sessions")
async def chat_sessions(user=Depends(current_user)):
    if user["role"] == "admin":
        docs = await db.chat_sessions.find({}, {"_id": 0}).sort("last_message_at", -1).to_list(200)
    else:
        docs = await db.chat_sessions.find({"user_id": user["id"]}, {"_id": 0}).sort("last_message_at", -1).to_list(50)
    return docs


@api.get("/chat/session/{sid}")
async def chat_session_detail(sid: str, user=Depends(current_user)):
    s = await db.chat_sessions.find_one({"id": sid}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Not found")
    if user["role"] == "user" and s["user_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    msgs = await db.chat_messages.find({"session_id": sid}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return {"session": s, "messages": msgs}


@api.post("/chat/session/{sid}/end")
async def chat_end(sid: str, admin=Depends(require_roles("admin"))):
    await db.chat_sessions.update_one({"id": sid}, {"$set": {"status": "ended", "ended_at": now_iso()}})
    return {"ok": True}


# ---------- admin ----------
@api.get("/admin/stats")
async def admin_stats(admin=Depends(require_roles("admin"))):
    total_orders = await db.orders.count_documents({})
    completed = await db.orders.count_documents({"status": "completed"})
    pending = await db.orders.count_documents({"status": "pending"})
    users = await db.users.count_documents({"role": "user"})
    techs = await db.users.count_documents({"role": "technician"})
    revenue_pipe = [{"$match": {"status": {"$ne": "cancelled"}}}, {"$group": {"_id": None, "total": {"$sum": "$total"}}}]
    r = await db.orders.aggregate(revenue_pipe).to_list(1)
    revenue = r[0]["total"] if r else 0
    # last 7 days orders
    orders = await db.orders.find({}, {"_id": 0, "created_at": 1, "total": 1}).sort("created_at", -1).to_list(500)
    return {
        "total_orders": total_orders,
        "completed": completed,
        "pending": pending,
        "users": users,
        "technicians": techs,
        "revenue": revenue,
        "recent": orders[:30],
    }


@api.get("/admin/users")
async def admin_users(admin=Depends(require_roles("admin"))):
    docs = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(500)
    return docs


class CreateTechIn(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None


@api.post("/admin/technicians")
async def create_tech(body: CreateTechIn, admin=Depends(require_roles("admin"))):
    if await db.users.find_one({"email": body.email.lower()}):
        raise HTTPException(409, "Email exists")
    uid = new_id()
    doc = {
        "id": uid,
        "email": body.email.lower(),
        "password_hash": hash_pw(body.password),
        "name": body.name,
        "phone": body.phone,
        "role": "technician",
        "auth_provider": "local",
        "wallet_balance": 0,
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    return await build_user_public(uid)


@api.delete("/admin/users/{uid}")
async def delete_user(uid: str, admin=Depends(require_roles("admin"))):
    await db.users.delete_one({"id": uid, "role": {"$ne": "admin"}})
    return {"ok": True}


@api.get("/admin/technicians")
async def admin_techs(admin=Depends(require_roles("admin"))):
    docs = await db.users.find({"role": "technician"}, {"_id": 0, "password_hash": 0}).to_list(200)
    return docs


# ---------- razorpay (mock-compatible) ----------
@api.post("/payments/order")
async def payment_order(amount: int, user=Depends(current_user)):
    """Create a payment order. If Razorpay keys are configured, use them.
    Otherwise return a mock order so the flow completes end-to-end.
    """
    key_id = os.environ.get("RAZORPAY_KEY_ID")
    key_secret = os.environ.get("RAZORPAY_KEY_SECRET")
    if key_id and key_secret:
        # real razorpay would be called here; keeping stub for now
        pass
    order_id = "order_" + uuid.uuid4().hex[:14]
    await db.payment_orders.insert_one({
        "id": order_id, "user_id": user["id"], "amount": amount * 100,
        "currency": "INR", "status": "created", "created_at": now_iso(),
        "mode": "mock" if not key_id else "razorpay",
    })
    return {
        "order_id": order_id,
        "amount": amount * 100,
        "currency": "INR",
        "key_id": key_id or "rzp_mock_key",
        "mode": "mock" if not key_id else "razorpay",
    }


@api.post("/payments/verify")
async def payment_verify(order_id: str, payment_id: Optional[str] = None, signature: Optional[str] = None, user=Depends(current_user)):
    key_secret = os.environ.get("RAZORPAY_KEY_SECRET")
    if key_secret and payment_id and signature:
        msg = f"{order_id}|{payment_id}".encode()
        expected = hmac.new(key_secret.encode(), msg, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature):
            raise HTTPException(400, "Invalid signature")
    await db.payment_orders.update_one({"id": order_id}, {"$set": {"status": "paid", "payment_id": payment_id or ("pay_" + uuid.uuid4().hex[:12])}})
    return {"ok": True, "status": "paid"}


# ---------- seed ----------
@api.post("/seed")
async def seed():
    """Idempotent seed for admins + demo brands/issues/products."""
    admin_emails = ["coralreaf.live.in@gmail.com", "kernirahul81@gmail.com", "kernirahul811@gmail.com"]
    admin_password = "nanukerniK123*@"
    for email in admin_emails:
        existing = await db.users.find_one({"email": email.lower()})
        if not existing:
            uid = new_id()
            await db.users.insert_one({
                "id": uid,
                "email": email.lower(),
                "password_hash": hash_pw(admin_password),
                "name": email.split("@")[0],
                "phone": None,
                "role": "admin",
                "auth_provider": "local",
                "referral_code": gen_referral_code(email),
                "wallet_balance": 0,
                "created_at": now_iso(),
            })
        else:
            await db.users.update_one({"email": email.lower()}, {"$set": {"role": "admin", "password_hash": hash_pw(admin_password)}})

    # demo technician
    if not await db.users.find_one({"email": "tech@fixitz.in"}):
        await db.users.insert_one({
            "id": new_id(), "email": "tech@fixitz.in",
            "password_hash": hash_pw("Tech@12345"),
            "name": "Ramesh Singh", "phone": "+91-9000000001",
            "role": "technician", "auth_provider": "local",
            "wallet_balance": 0, "created_at": now_iso(),
        })

    # brands
    brands = ["Apple", "Samsung", "Xiaomi", "OnePlus", "Realme", "Oppo", "Vivo", "Motorola", "Nothing", "Poco", "Google", "Nokia"]
    for i, b in enumerate(brands):
        await db.brands.update_one({"name": b}, {"$setOnInsert": {
            "id": new_id(), "name": b, "logo": None, "order": i, "created_at": now_iso(),
        }}, upsert=True)

    # models per brand (sample scalable set)
    models_map = {
        "Apple": ["iPhone 11", "iPhone 12", "iPhone 13", "iPhone 14", "iPhone 15", "iPhone 15 Pro", "iPhone 15 Pro Max", "iPhone SE"],
        "Samsung": ["Galaxy S23", "Galaxy S24", "Galaxy S24 Ultra", "Galaxy A54", "Galaxy M14", "Galaxy F14", "Galaxy Note 20"],
        "Xiaomi": ["Redmi Note 12", "Redmi Note 13", "Redmi 12", "Mi 11X", "Mi 13 Pro", "Redmi K70"],
        "OnePlus": ["OnePlus 11", "OnePlus 12", "OnePlus Nord 3", "OnePlus 10 Pro", "OnePlus Nord CE 3"],
        "Realme": ["Realme 11 Pro", "Realme Narzo 60", "Realme GT 5", "Realme C55"],
        "Oppo": ["Reno 10", "Reno 11", "Oppo F25", "Oppo A78"],
        "Vivo": ["Vivo V29", "Vivo Y100", "Vivo X100", "Vivo T2"],
        "Motorola": ["Edge 40", "Moto G84", "Moto G54"],
        "Nothing": ["Phone 1", "Phone 2", "Phone 2a"],
        "Poco": ["Poco X6", "Poco X6 Pro", "Poco F5", "Poco M6"],
        "Google": ["Pixel 7", "Pixel 8", "Pixel 8 Pro"],
        "Nokia": ["Nokia G42", "Nokia X30"],
    }
    for bname, models in models_map.items():
        b = await db.brands.find_one({"name": bname})
        if not b:
            continue
        for m in models:
            await db.models.update_one({"brand_id": b["id"], "name": m}, {"$setOnInsert": {
                "id": new_id(), "brand_id": b["id"], "name": m, "image": None, "created_at": now_iso(),
            }}, upsert=True)

    # issues
    issues = [
        ("Screen Replacement", "Cracked or broken display", "monitor", 1499),
        ("Battery Replacement", "Battery draining fast", "battery", 1499),
        ("Charging Port", "Not charging or loose port", "plug", 1499),
        ("Water Damage", "Liquid damage repair", "droplet", 2999),
        ("Speaker Repair", "Muffled or no sound", "volume-2", 999),
        ("Camera Repair", "Blurry or broken camera", "camera", 1799),
        ("Software Issue", "Hang, restart, slow phone", "cpu", 499),
        ("Back Panel", "Broken back glass", "shield", 1299),
    ]
    for name, desc, icon, price in issues:
        await db.issues.update_one({"name": name}, {"$setOnInsert": {
            "id": new_id(), "name": name, "description": desc, "icon": icon, "base_price": price,
            "created_at": now_iso(),
        }}, upsert=True)

    # products
    products = [
        ("Fast Charger 25W", "Chargers", 699, 999, "Type-C 25W adaptive fast charger", ["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600"]),
        ("Power Bank 20000mAh", "Power", 1899, 2499, "22.5W dual output power bank", ["https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=600"]),
        ("AirPods-style Earbuds", "Audio", 1499, 2999, "TWS earbuds with ENC", ["https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=600"]),
        ("Carbon Fibre Case", "Cases", 499, 999, "Slim shockproof case", ["https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=600"]),
        ("Tempered Glass", "Screen Guards", 199, 499, "9H hardness full glue", ["https://images.unsplash.com/photo-1512428559087-560fa5ceab42?w=600"]),
        ("Type-C Cable 1m", "Cables", 249, 499, "60W braided cable", ["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600"]),
        ("Wireless Charger 15W", "Chargers", 1299, 1999, "Qi certified magnetic charger", ["https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=600"]),
        ("Bluetooth Speaker", "Audio", 1999, 3499, "10W stereo IPX7 waterproof", ["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600"]),
    ]
    for name, cat, price, mrp, desc, images in products:
        await db.products.update_one({"name": name}, {"$setOnInsert": {
            "id": new_id(), "name": name, "category": cat, "price": price, "mrp": mrp,
            "description": desc, "images": images, "stock": 25, "created_at": now_iso(),
        }}, upsert=True)

    # sample coupon
    await db.coupons.update_one({"code": "WELCOME50"}, {"$setOnInsert": {
        "id": new_id(), "code": "WELCOME50", "discount_type": "percent",
        "value": 50, "max_discount": 500, "min_order": 500, "active": True,
        "expires_at": None, "created_at": now_iso(),
    }}, upsert=True)
    await db.coupons.update_one({"code": "FLAT100"}, {"$setOnInsert": {
        "id": new_id(), "code": "FLAT100", "discount_type": "flat",
        "value": 100, "min_order": 500, "active": True,
        "expires_at": None, "created_at": now_iso(),
    }}, upsert=True)

    # banners
    banners = [
        {"title": "Repair Your Mobile at Home in 30 Minutes", "subtitle": "Certified technicians · genuine parts · 6-month warranty", "image": "https://images.unsplash.com/photo-1587840171670-8a1f5253b1cd?w=900&q=70", "cta_text": "Book Now", "cta_link": "/repair", "gradient": "from-[#FF6A00] via-[#FF4B1F] to-[#FFC107]", "order": 0, "active": True},
        {"title": "50% OFF Screen Repair", "subtitle": "This weekend only — Jammu doorstep service", "image": "https://images.unsplash.com/photo-1601972602288-3be527b4f18d?w=900&q=70", "cta_text": "Grab Offer", "cta_link": "/repair", "gradient": "from-[#111] via-[#FF4B1F] to-[#FFC107]", "order": 1, "active": True},
        {"title": "Genuine Accessories · Same-day Delivery", "subtitle": "Cases, chargers, cables, buds — Flat 20% off", "image": "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=900&q=70", "cta_text": "Shop Now", "cta_link": "/shop", "gradient": "from-[#4A7BFF] via-[#7C5CFF] to-[#FF6A00]", "order": 2, "active": True},
    ]
    for b in banners:
        await db.banners.update_one({"title": b["title"]}, {"$setOnInsert": {"id": new_id(), **b, "created_at": now_iso()}}, upsert=True)

    # FAQs
    faqs = [
        ("How long does a repair take?", "Most repairs are completed at your doorstep in 30-45 minutes."),
        ("Do you use genuine parts?", "Yes, we use manufacturer-grade genuine parts and provide a 6-month warranty on all repairs."),
        ("Where do you service?", "Currently across Jammu, J&K. We are expanding to Srinagar, Katra and Udhampur soon."),
        ("How does COD advance work?", "You pay ₹100 online to confirm the slot. The balance is paid in cash after successful repair."),
        ("What if my issue is not listed?", "Tap 'Live Chat' or call our team — we handle almost every mobile repair issue."),
        ("Can I reschedule my slot?", "Yes, from the order detail page or via live chat, up to 2 hours before the slot."),
    ]
    for i, (q, a) in enumerate(faqs):
        await db.faqs.update_one({"question": q}, {"$setOnInsert": {"id": new_id(), "question": q, "answer": a, "order": i, "created_at": now_iso()}}, upsert=True)

    # reviews
    reviews = [
        ("Rahul Sharma", 5, "Booked screen replacement for my iPhone 12 in Gandhi Nagar. Technician arrived in 25 mins, done in 30. Original glass, warranty card provided.", "Jammu"),
        ("Priya Gupta", 5, "Wonderful service! Battery replacement for Redmi Note 12 done at home. Very polite technician and reasonable price.", "Jammu"),
        ("Amit Kumar", 5, "FixitZ saved my day. Water damage on my Samsung — team fixed it in 2 hours flat. Highly recommended.", "Bakshi Nagar"),
        ("Neha Verma", 4, "Fast doorstep service, transparent pricing. Only reason for 4 stars is a small delay in slot but they informed early.", "Trikuta Nagar"),
        ("Vikram Singh", 5, "Charging port issue on OnePlus fixed in 20 mins. Wallet cashback also worked. Trustworthy team.", "Jammu"),
        ("Anjali Rao", 5, "Ordered a wireless charger — arrived the same day. Quality is genuine. Will use again.", "Gandhi Nagar"),
    ]
    for name, rating, text, city in reviews:
        await db.reviews.update_one({"name": name, "text": text}, {"$setOnInsert": {
            "id": new_id(), "name": name, "rating": rating, "text": text, "city": city,
            "avatar": None, "created_at": now_iso(),
        }}, upsert=True)

    # site config default
    await db.site_config.update_one({"id": "singleton"}, {"$setOnInsert": {
        "id": "singleton", "phone": "+91-9000000000", "email": "support@fixitz.in",
        "whatsapp": "+919000000000", "address": "Gandhi Nagar, Jammu, J&K - 180004",
        "hero_tagline": "Repair Your Mobile at Home in 30 Minutes", "referral_reward": 100,
    }}, upsert=True)

    return {"ok": True, "admins": admin_emails, "tech": "tech@fixitz.in / Tech@12345"}


# ---------- banners ----------
class BannerIn(BaseModel):
    title: str
    subtitle: Optional[str] = None
    image: Optional[str] = None  # base64 or URL
    cta_text: str = "Book Now"
    cta_link: str = "/repair"
    gradient: str = "from-[#FF6A00] to-[#FFC107]"
    order: int = 0
    active: bool = True


@api.get("/banners")
async def list_banners():
    docs = await db.banners.find({"active": True}, {"_id": 0}).sort("order", 1).to_list(50)
    return docs


@api.get("/banners/all")
async def list_all_banners(admin=Depends(require_roles("admin"))):
    docs = await db.banners.find({}, {"_id": 0}).sort("order", 1).to_list(100)
    return docs


@api.post("/banners")
async def create_banner(body: BannerIn, admin=Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_iso()}
    await db.banners.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/banners/{bid}")
async def update_banner(bid: str, body: BannerIn, admin=Depends(require_roles("admin"))):
    await db.banners.update_one({"id": bid}, {"$set": body.model_dump()})
    return await db.banners.find_one({"id": bid}, {"_id": 0})


@api.delete("/banners/{bid}")
async def delete_banner(bid: str, admin=Depends(require_roles("admin"))):
    await db.banners.delete_one({"id": bid})
    return {"ok": True}


# ---------- FAQs ----------
class FAQIn(BaseModel):
    question: str
    answer: str
    order: int = 0


@api.get("/faqs")
async def list_faqs():
    return await db.faqs.find({}, {"_id": 0}).sort("order", 1).to_list(100)


@api.post("/faqs")
async def create_faq(body: FAQIn, admin=Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_iso()}
    await db.faqs.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.patch("/faqs/{fid}")
async def update_faq(fid: str, body: FAQIn, admin=Depends(require_roles("admin"))):
    await db.faqs.update_one({"id": fid}, {"$set": body.model_dump()})
    return await db.faqs.find_one({"id": fid}, {"_id": 0})


@api.delete("/faqs/{fid}")
async def delete_faq(fid: str, admin=Depends(require_roles("admin"))):
    await db.faqs.delete_one({"id": fid})
    return {"ok": True}


# ---------- reviews ----------
class ReviewIn(BaseModel):
    name: str
    rating: int = 5
    text: str
    city: str = "Jammu"
    avatar: Optional[str] = None


@api.get("/reviews")
async def list_reviews():
    return await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api.post("/reviews")
async def create_review(body: ReviewIn, admin=Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": now_iso()}
    await db.reviews.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.delete("/reviews/{rid}")
async def delete_review(rid: str, admin=Depends(require_roles("admin"))):
    await db.reviews.delete_one({"id": rid})
    return {"ok": True}


# ---------- site config ----------
class SiteConfigIn(BaseModel):
    phone: str
    email: str
    whatsapp: str
    address: str
    hero_tagline: Optional[str] = None
    referral_reward: int = 100


@api.get("/site-config")
async def get_site_config():
    doc = await db.site_config.find_one({"id": "singleton"}, {"_id": 0})
    if not doc:
        doc = {
            "id": "singleton",
            "phone": "+91-9000000000",
            "email": "support@fixitz.in",
            "whatsapp": "+919000000000",
            "address": "Gandhi Nagar, Jammu, J&K - 180004",
            "hero_tagline": "Repair Your Mobile at Home in 30 Minutes",
            "referral_reward": 100,
        }
        await db.site_config.insert_one(doc)
        doc.pop("_id", None)
    return doc


@api.put("/site-config")
async def update_site_config(body: SiteConfigIn, admin=Depends(require_roles("admin"))):
    payload = body.model_dump()
    payload["id"] = "singleton"
    await db.site_config.update_one({"id": "singleton"}, {"$set": payload}, upsert=True)
    return payload


# ---------- referrals admin ----------
@api.get("/admin/referrals")
async def admin_referrals(admin=Depends(require_roles("admin"))):
    refs = await db.referrals.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    ids = {r["referrer_id"] for r in refs} | {r["referred_id"] for r in refs}
    users = {u["id"]: u async for u in db.users.find({"id": {"$in": list(ids)}}, {"_id": 0, "password_hash": 0})}
    for r in refs:
        r["referrer"] = users.get(r["referrer_id"], {}).get("email")
        r["referred"] = users.get(r["referred_id"], {}).get("email")
    return refs


class ReferralRewardIn(BaseModel):
    amount: int


@api.post("/admin/referrals/{rid}/reward")
async def admin_referral_reward(rid: str, body: ReferralRewardIn, admin=Depends(require_roles("admin"))):
    r = await db.referrals.find_one({"id": rid})
    if not r:
        raise HTTPException(404, "Not found")
    if r.get("reward_given"):
        raise HTTPException(400, "Already rewarded")
    await db.users.update_one({"id": r["referrer_id"]}, {"$inc": {"wallet_balance": body.amount}})
    await db.wallet_txns.insert_one({
        "id": new_id(), "user_id": r["referrer_id"], "type": "credit",
        "amount": body.amount, "reason": "Referral reward (manual)",
        "created_at": now_iso(),
    })
    await db.referrals.update_one({"id": rid}, {"$set": {"reward_given": True, "status": "completed"}})
    await db.notifications.insert_one({
        "id": new_id(), "user_id": r["referrer_id"], "title": "Referral reward!",
        "body": f"₹{body.amount} credited to your wallet.",
        "read": False, "created_at": now_iso(),
    })
    return {"ok": True}


# ---------- health ----------
@api.get("/")
async def root():
    return {"service": "FixitZ", "status": "ok"}


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    # auto-seed admins on first boot
    if await db.users.count_documents({"role": "admin"}) == 0:
        try:
            await seed()
        except Exception as e:
            log.exception("seed failed: %s", e)


@app.on_event("shutdown")
async def shutdown():
    client.close()
