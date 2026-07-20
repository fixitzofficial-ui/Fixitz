import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { Heart, ShoppingBag, ArrowLeft, Minus, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

export function ShopList() {
  const nav = useNavigate();
  const [products, setProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");

  const load = async () => {
    const [p, w, c] = await Promise.all([api.get("/products"), api.get("/wishlist"), api.get("/cart")]);
    setProducts(p.data); setWishlist(w.data.product_ids); setCart(c.data.items || []);
  };
  useEffect(() => { load(); }, []);

  const cats = useMemo(() => ["All", ...Array.from(new Set(products.map(p => p.category)))], [products]);
  const filtered = products.filter(p => (cat==="All" || p.category===cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase())));

  const toggleWl = async (id) => {
    const { data } = await api.post(`/wishlist/toggle/${id}`);
    setWishlist(data.product_ids);
  };
  const addCart = async (id) => {
    const { data } = await api.post("/cart/add", { product_id: id, quantity: 1 });
    setCart(data.items);
    toast.success("Added to cart");
  };

  return (
    <div>
      <div className="blue-grad text-white pt-8 pb-10 px-4 rounded-b-[28px] relative">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black">Shop</h1>
            <p className="text-xs opacity-85">Genuine accessories · Same day delivery</p>
          </div>
          <button data-testid="open-cart" onClick={()=>nav("/cart")} className="relative w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <ShoppingBag size={18}/>
            {cart.length > 0 && <span className="absolute -top-1 -right-1 bg-yellow-300 text-black rounded-full text-[10px] w-5 h-5 flex items-center justify-center font-bold">{cart.length}</span>}
          </button>
        </div>
        <div className="mt-4 bg-white rounded-full flex items-center p-1.5 shadow-lg">
          <Search size={18} className="ml-3 text-blue-500"/>
          <input data-testid="shop-search" value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Search products..." className="flex-1 px-3 outline-none text-[#1a1a1a] text-sm"/>
        </div>
      </div>
      <div className="px-4 mt-4">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
          {cats.map(c => (
            <button key={c} onClick={()=>setCat(c)} data-testid={`cat-${c}`} className={`text-xs rounded-full px-4 py-2 font-semibold whitespace-nowrap ${cat===c ? "bg-gradient-to-r from-[#4A7BFF] to-[#7C5CFF] text-white" : "bg-white text-gray-600 border border-gray-200"}`}>{c}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          {filtered.map(p => (
            <div key={p.id} className="bg-white rounded-2xl p-2 shadow-sm">
              <button onClick={()=>nav(`/shop/${p.id}`)} data-testid={`product-${p.id}`} className="w-full text-left">
                <div className="aspect-square bg-gray-50 rounded-xl overflow-hidden mb-2 relative">
                  {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover"/>}
                  <button onClick={(e)=>{e.stopPropagation(); toggleWl(p.id);}} data-testid={`wl-${p.id}`} className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white flex items-center justify-center shadow">
                    <Heart size={16} className={wishlist.includes(p.id) ? "text-pink-500 fill-pink-500" : "text-gray-400"}/>
                  </button>
                </div>
                <div className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">{p.category}</div>
                <div className="text-sm font-bold truncate">{p.name}</div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <div className="text-[#FF4B1F] font-black text-sm">₹{p.price}</div>
                  {p.mrp && p.mrp > p.price && <div className="text-xs text-gray-400 line-through">₹{p.mrp}</div>}
                </div>
              </button>
              <button onClick={()=>addCart(p.id)} data-testid={`add-cart-${p.id}`} className="w-full mt-2 py-2 rounded-xl bg-black text-white text-xs font-bold">Add to cart</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [wl, setWl] = useState(false);
  useEffect(() => {
    (async () => {
      const { data } = await api.get(`/products/${id}`);
      setP(data);
      const w = await api.get("/wishlist");
      setWl(w.data.product_ids.includes(id));
    })();
  }, [id]);
  if (!p) return <div className="p-6">Loading...</div>;
  const addCart = async () => { await api.post("/cart/add", { product_id: p.id, quantity: 1 }); toast.success("Added"); };
  return (
    <div>
      <div className="relative">
        <img src={p.images?.[0]} alt={p.name} className="w-full aspect-square object-cover"/>
        <button onClick={()=>nav(-1)} className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white shadow flex items-center justify-center"><ArrowLeft/></button>
        <button data-testid="pd-wl" onClick={async()=>{const {data} = await api.post(`/wishlist/toggle/${p.id}`); setWl(data.product_ids.includes(p.id));}} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white shadow flex items-center justify-center">
          <Heart size={18} className={wl ? "text-pink-500 fill-pink-500" : "text-gray-400"}/>
        </button>
      </div>
      <div className="p-4">
        <div className="text-xs uppercase text-gray-500 font-semibold">{p.category}</div>
        <h1 className="text-2xl font-black mt-1">{p.name}</h1>
        <div className="flex items-baseline gap-2 mt-2">
          <div className="text-[#FF4B1F] font-black text-2xl">₹{p.price}</div>
          {p.mrp && <div className="text-sm text-gray-400 line-through">₹{p.mrp}</div>}
        </div>
        <p className="text-sm text-gray-600 mt-3">{p.description}</p>
        <button data-testid="pd-add-cart" onClick={addCart} className="w-full mt-6 py-4 rounded-2xl bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white font-black shadow-lg shadow-orange-500/40">Add to cart</button>
      </div>
    </div>
  );
}

export function Cart() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState({});
  const [coupon, setCoupon] = useState("");
  const [couponInfo, setCouponInfo] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [address, setAddress] = useState(null);
  const [payment, setPayment] = useState("prepaid");

  const load = async () => {
    const c = await api.get("/cart");
    setItems(c.data.items || []);
    if (c.data.items?.length) {
      const p = await api.get("/products");
      const map = {}; p.data.forEach(x => map[x.id] = x);
      setProducts(map);
    }
    const a = await api.get("/addresses"); setAddresses(a.data);
    if (a.data.length) setAddress(a.data[0].id);
  };
  useEffect(() => { load(); }, []);

  const subtotal = items.reduce((s, it) => s + (products[it.product_id]?.price || 0) * it.quantity, 0);
  const discount = couponInfo?.discount || 0;
  const total = subtotal - discount;

  const remove = async (pid) => { await api.post(`/cart/remove/${pid}`); load(); };
  const applyC = async () => {
    try { const { data } = await api.post("/coupons/apply", null, { params: { code: coupon, amount: subtotal } }); setCouponInfo(data); toast.success("Applied"); }
    catch(e){ toast.error(e.response?.data?.detail || "Invalid coupon"); }
  };
  const checkout = async () => {
    if (!address) return toast.error("Add address");
    const orderItems = items.map(it => ({ product_id: it.product_id, name: products[it.product_id]?.name, price: products[it.product_id]?.price, quantity: it.quantity, image: products[it.product_id]?.images?.[0] }));
    const { data: o } = await api.post("/orders", { type: "shop", items: orderItems, address_id: address, payment_method: payment, coupon_code: couponInfo?.coupon?.code });
    if (o.amount_paid_now > 0) {
      const { data: po } = await api.post("/payments/order", null, { params: { amount: o.amount_paid_now }});
      await api.post("/payments/verify", null, { params: { order_id: po.order_id }});
    }
    await api.post("/cart/clear");
    nav(`/success/${o.id}`);
  };

  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px]">
        <div className="flex items-center gap-3">
          <button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button>
          <h1 className="text-2xl font-black">Cart ({items.length})</h1>
        </div>
      </div>
      <div className="px-4 mt-4 space-y-2">
        {items.length === 0 && <div className="text-center py-16 text-gray-500">Cart is empty</div>}
        {items.map(it => { const p = products[it.product_id]; if (!p) return null; return (
          <div key={it.product_id} className="bg-white rounded-2xl p-3 flex gap-3 shadow-sm">
            <img src={p.images?.[0]} className="w-16 h-16 rounded-xl object-cover"/>
            <div className="flex-1">
              <div className="font-bold text-sm">{p.name}</div>
              <div className="text-[#FF4B1F] font-black text-sm">₹{p.price} × {it.quantity}</div>
            </div>
            <button data-testid={`cart-rm-${it.product_id}`} onClick={()=>remove(it.product_id)} className="w-9 h-9 rounded-full bg-red-50 text-red-500 flex items-center justify-center"><Trash2 size={16}/></button>
          </div>
        );})}
      </div>
      {items.length > 0 && (
        <div className="px-4 mt-4 space-y-3 pb-6">
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex gap-2">
              <input data-testid="cart-coupon" value={coupon} onChange={(e)=>setCoupon(e.target.value)} placeholder="Coupon code" className="flex-1 bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
              <button onClick={applyC} className="bg-black text-white rounded-xl px-4 text-sm font-semibold">Apply</button>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">Address</div>
            {addresses.length === 0 ? (
              <button onClick={()=>nav("/profile/addresses")} className="text-sm text-[#FF6A00] font-semibold">+ Add address</button>
            ) : addresses.map(a => (
              <label key={a.id} className={`flex gap-2 p-2 rounded-xl border mb-1 ${address===a.id ? "border-[#FF6A00] bg-orange-50" : "border-gray-200"}`}>
                <input type="radio" checked={address===a.id} onChange={()=>setAddress(a.id)}/>
                <div className="text-xs"><div className="font-bold text-sm">{a.label}</div><div>{a.line1}, {a.city}</div></div>
              </label>
            ))}
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">Payment</div>
            <button onClick={()=>setPayment("prepaid")} className={`w-full flex justify-between p-2.5 rounded-xl border mb-2 text-sm ${payment==="prepaid" ? "border-[#FF6A00] bg-orange-50" : "border-gray-200"}`}><span className="font-bold">Pay online (Razorpay)</span><input type="radio" checked={payment==="prepaid"} readOnly/></button>
            <button onClick={()=>setPayment("cod_advance")} className={`w-full flex justify-between p-2.5 rounded-xl border text-sm ${payment==="cod_advance" ? "border-[#FF6A00] bg-orange-50" : "border-gray-200"}`}><span className="font-bold">COD + ₹100 advance</span><input type="radio" checked={payment==="cod_advance"} readOnly/></button>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>₹{subtotal}</span></div>
            {discount > 0 && <div className="flex justify-between text-sm text-emerald-600"><span>Discount</span><span>-₹{discount}</span></div>}
            <div className="flex justify-between font-black text-lg mt-1 pt-1 border-t"><span>Total</span><span className="text-[#FF6A00]">₹{total}</span></div>
          </div>
          <button data-testid="checkout-btn" onClick={checkout} className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#FF6A00] via-[#FF4B1F] to-[#FFC107] text-white font-black shadow-lg shadow-orange-500/40">Checkout</button>
        </div>
      )}
    </div>
  );
}
