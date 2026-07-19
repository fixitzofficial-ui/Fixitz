import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { User as UserIcon, Wallet, ChevronRight, MapPin, Heart, Ticket, Gift, ClipboardList, LogOut, HelpCircle, FileText, Bell, ArrowLeft, Trash2, Plus, Copy } from "lucide-react";
import { toast } from "sonner";

export function Profile() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [wallet, setWallet] = useState(0);
  useEffect(() => { api.get("/wallet").then(r => setWallet(r.data.balance)); }, []);
  if (!user) return null;
  const items = [
    { key: "orders", label: "My Orders", sub: "History & tracking", icon: ClipboardList, path: "/orders", bg: "bg-orange-100", color: "text-[#FF4B1F]" },
    { key: "addresses", label: "Addresses", sub: "Manage delivery", icon: MapPin, path: "/profile/addresses", bg: "bg-purple-100", color: "text-purple-600" },
    { key: "wishlist", label: "Wishlist", sub: "Products you love", icon: Heart, path: "/profile/wishlist", bg: "bg-pink-100", color: "text-pink-500" },
    { key: "coupons", label: "Coupons", sub: "Available offers", icon: Ticket, path: "/profile/coupons", bg: "bg-yellow-100", color: "text-yellow-600" },
    { key: "refer", label: "Refer & Earn", sub: "₹100 for every friend", icon: Gift, path: "/profile/refer", bg: "bg-emerald-100", color: "text-emerald-600" },
    { key: "notifications", label: "Notifications", sub: "Order & chat updates", icon: Bell, path: "/notifications", bg: "bg-blue-100", color: "text-blue-500" },
    { key: "help", label: "Help Center", sub: "Support & FAQs", icon: HelpCircle, path: "/legal/help", bg: "bg-gray-100", color: "text-gray-600" },
    { key: "legal", label: "Legal & Policies", sub: "Terms, refund, privacy", icon: FileText, path: "/legal/terms", bg: "bg-gray-100", color: "text-gray-600" },
  ];
  return (
    <div>
      <div className="hero-grad text-white pt-8 pb-10 px-4 rounded-b-[28px]">
        <h1 className="text-3xl font-black">Profile</h1>
        <p className="text-xs opacity-85 mt-1">Manage your account & preferences</p>
      </div>
      <div className="px-4 -mt-6 space-y-3">
        <div className="bg-white rounded-2xl p-4 flex items-center gap-3 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white flex items-center justify-center"><UserIcon/></div>
          <div className="flex-1">
            <div className="font-black text-lg">{user.name}</div>
            <div className="text-sm text-gray-500">{user.email}</div>
            <div className="text-xs text-gray-400">{user.phone || "Add phone"}</div>
          </div>
          {user.role !== "user" && <span className="bg-black text-white text-[10px] rounded-full px-2 py-1 uppercase font-bold">{user.role}</span>}
        </div>
        <button data-testid="profile-wallet" onClick={() => nav("/wallet")} className="w-full blue-grad text-white rounded-2xl p-4 flex items-center justify-between shadow-lg shadow-blue-500/30">
          <div className="text-left">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-1"><Wallet size={18}/></div>
            <div className="text-xs opacity-90">Wallet Balance</div>
            <div className="text-2xl font-black">₹{wallet}</div>
          </div>
          <ChevronRight/>
        </button>
        <div className="text-[11px] uppercase tracking-[0.15em] text-gray-500 font-semibold px-1 pt-2">Account</div>
        {items.map(it => {
          const Icon = it.icon;
          return (
            <button data-testid={`profile-${it.key}`} key={it.key} onClick={() => nav(it.path)} className="w-full bg-white rounded-2xl p-4 flex items-center gap-3 shadow-sm active:scale-98 text-left">
              <div className={`w-10 h-10 rounded-xl ${it.bg} flex items-center justify-center`}><Icon className={it.color} size={18}/></div>
              <div className="flex-1"><div className="font-bold text-sm">{it.label}</div><div className="text-xs text-gray-500">{it.sub}</div></div>
              <ChevronRight className="text-gray-400"/>
            </button>
          );
        })}
        {user.role === "admin" && <button onClick={() => nav("/admin")} className="w-full bg-black text-white rounded-2xl py-3 font-bold">Open Admin Panel</button>}
        {user.role === "technician" && <button onClick={() => nav("/tech")} className="w-full bg-black text-white rounded-2xl py-3 font-bold">Open Technician Panel</button>}
        <button data-testid="logout" onClick={() => { logout(); nav("/auth"); }} className="w-full text-red-500 rounded-2xl py-3 font-semibold flex items-center justify-center gap-2"><LogOut size={16}/> Logout</button>
      </div>
    </div>
  );
}

export function WalletPage() {
  const nav = useNavigate();
  const [data, setData] = useState({ balance: 0, transactions: [] });
  const [amt, setAmt] = useState(500);
  const load = async () => setData((await api.get("/wallet")).data);
  useEffect(() => { load(); }, []);
  const topup = async () => {
    const { data: po } = await api.post("/payments/order", null, { params: { amount: amt }});
    await api.post("/payments/verify", null, { params: { order_id: po.order_id }});
    await api.post("/wallet/topup", { amount: amt });
    toast.success(`Added ₹${amt}`);
    load();
  };
  return (
    <div>
      <div className="blue-grad text-white pt-6 pb-10 px-4 rounded-b-[28px]">
        <div className="flex items-center gap-3 mb-4"><button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button><h1 className="text-2xl font-black">Wallet</h1></div>
        <div className="text-xs opacity-85">Available balance</div>
        <div className="text-5xl font-black mt-1">₹{data.balance}</div>
        <div className="mt-4 flex gap-2">
          <input type="number" value={amt} onChange={(e)=>setAmt(Number(e.target.value))} className="flex-1 bg-white/20 backdrop-blur rounded-xl px-3 py-2 text-white placeholder-white/60 outline-none" placeholder="Amount"/>
          <button data-testid="wallet-topup" onClick={topup} className="bg-white text-blue-600 font-bold rounded-xl px-5">Top up</button>
        </div>
      </div>
      <div className="px-4 mt-4">
        <div className="text-[11px] uppercase tracking-[0.15em] text-gray-500 font-semibold mb-2">Transactions</div>
        {data.transactions.length === 0 && <div className="text-center text-sm text-gray-500 py-8">No transactions yet</div>}
        {data.transactions.map(t => (
          <div key={t.id} className="bg-white rounded-2xl p-3 flex items-center justify-between shadow-sm mb-2">
            <div><div className="text-sm font-bold">{t.reason}</div><div className="text-xs text-gray-500">{new Date(t.created_at).toLocaleString()}</div></div>
            <div className={`font-black ${t.type==="credit" ? "text-emerald-600" : "text-red-500"}`}>{t.type==="credit"?"+":"-"}₹{t.amount}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Wishlist() {
  const nav = useNavigate();
  const [products, setProducts] = useState([]);
  useEffect(() => { api.get("/wishlist").then(r => setProducts(r.data.products)); }, []);
  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px] flex items-center gap-3"><button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button><h1 className="text-2xl font-black">Wishlist</h1></div>
      <div className="px-4 mt-4 grid grid-cols-2 gap-3">
        {products.length === 0 && <div className="col-span-2 text-center py-12 text-gray-500">Wishlist is empty</div>}
        {products.map(p => (
          <button key={p.id} onClick={()=>nav(`/shop/${p.id}`)} className="bg-white rounded-2xl p-2 text-left shadow-sm active:scale-95">
            <div className="aspect-square bg-gray-50 rounded-xl overflow-hidden mb-2">{p.images?.[0] && <img src={p.images[0]} className="w-full h-full object-cover"/>}</div>
            <div className="text-sm font-bold truncate">{p.name}</div>
            <div className="text-[#FF4B1F] font-black text-sm">₹{p.price}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Addresses() {
  const nav = useNavigate();
  const [addrs, setAddrs] = useState([]);
  const [f, setF] = useState({ label: "Home", line1: "", pincode: "", phone: "" });
  const load = async () => setAddrs((await api.get("/addresses")).data);
  useEffect(() => { load(); }, []);
  const add = async () => { await api.post("/addresses", { ...f, city: "Jammu", state: "J&K" }); setF({ label: "Home", line1: "", pincode: "", phone: "" }); load(); toast.success("Added"); };
  const remove = async (id) => { await api.delete(`/addresses/${id}`); load(); };
  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px] flex items-center gap-3"><button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button><h1 className="text-2xl font-black">Addresses</h1></div>
      <div className="px-4 mt-4 space-y-3">
        {addrs.map(a => (
          <div key={a.id} className="bg-white rounded-2xl p-4 shadow-sm flex justify-between">
            <div><div className="font-bold text-sm">{a.label}</div><div className="text-xs text-gray-600">{a.line1}, {a.city} - {a.pincode}</div><div className="text-xs text-gray-500">{a.phone}</div></div>
            <button data-testid={`addr-rm-${a.id}`} onClick={()=>remove(a.id)} className="text-red-500"><Trash2 size={18}/></button>
          </div>
        ))}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
          <input placeholder="Label" value={f.label} onChange={(e)=>setF({...f, label: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
          <input data-testid="addr-line1" placeholder="Address" value={f.line1} onChange={(e)=>setF({...f, line1: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
          <div className="flex gap-2">
            <input data-testid="addr-pin" placeholder="Pincode" value={f.pincode} onChange={(e)=>setF({...f, pincode: e.target.value})} className="flex-1 bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
            <input data-testid="addr-phone" placeholder="Phone" value={f.phone} onChange={(e)=>setF({...f, phone: e.target.value})} className="flex-1 bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
          </div>
          <button data-testid="addr-add" onClick={add} className="w-full bg-black text-white rounded-xl py-2 text-sm font-bold flex items-center justify-center gap-1"><Plus size={16}/> Add address</button>
        </div>
      </div>
    </div>
  );
}

export function Coupons() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  useEffect(() => { api.get("/coupons").then(r => setItems(r.data)); }, []);
  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px] flex items-center gap-3"><button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button><h1 className="text-2xl font-black">Coupons</h1></div>
      <div className="px-4 mt-4 space-y-2">
        {items.map(c => (
          <div key={c.id} className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center"><Ticket className="text-[#FF4B1F]"/></div>
            <div className="flex-1"><div className="font-black">{c.code}</div><div className="text-xs text-gray-500">{c.discount_type==="flat" ? `Flat ₹${c.value} off` : `${c.value}% off`}{c.min_order ? ` · min ₹${c.min_order}` : ""}</div></div>
            <button onClick={()=>{navigator.clipboard.writeText(c.code); toast.success("Copied");}} className="text-[#FF4B1F] font-bold text-sm flex items-center gap-1"><Copy size={14}/>Copy</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReferEarn() {
  const nav = useNavigate();
  const [d, setD] = useState({ code: "", total_referrals: 0, completed: 0, rewards: 0 });
  useEffect(() => { api.get("/referrals").then(r => setD(r.data)); }, []);
  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px]"><div className="flex items-center gap-3"><button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button><h1 className="text-2xl font-black">Refer & Earn</h1></div><p className="text-xs opacity-85 mt-1">Get ₹100 wallet credit for every friend who completes a repair.</p></div>
      <div className="px-4 mt-4 space-y-3">
        <div className="bg-white rounded-2xl p-5 shadow-sm text-center">
          <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold">Your referral code</div>
          <div className="text-3xl font-black mt-2 text-[#FF4B1F]">{d.code}</div>
          <button onClick={() => { navigator.clipboard.writeText(d.code); toast.success("Copied"); }} className="mt-3 bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white px-6 py-2.5 rounded-full font-bold text-sm">Share code</button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white rounded-2xl p-3 text-center shadow-sm"><div className="text-2xl font-black">{d.total_referrals}</div><div className="text-[10px] uppercase text-gray-500 font-semibold">Total</div></div>
          <div className="bg-white rounded-2xl p-3 text-center shadow-sm"><div className="text-2xl font-black text-emerald-600">{d.completed}</div><div className="text-[10px] uppercase text-gray-500 font-semibold">Completed</div></div>
          <div className="bg-white rounded-2xl p-3 text-center shadow-sm"><div className="text-2xl font-black text-[#FF4B1F]">₹{d.rewards}</div><div className="text-[10px] uppercase text-gray-500 font-semibold">Earned</div></div>
        </div>
      </div>
    </div>
  );
}

export function Notifications() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  useEffect(() => { (async()=>{ const r = await api.get("/notifications"); setItems(r.data); await api.post("/notifications/read-all"); })(); }, []);
  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px] flex items-center gap-3"><button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button><h1 className="text-2xl font-black">Notifications</h1></div>
      <div className="px-4 mt-4 space-y-2">
        {items.length === 0 && <div className="text-center text-gray-500 py-12">You're all caught up</div>}
        {items.map(n => (
          <div key={n.id} className="bg-white rounded-2xl p-3 shadow-sm">
            <div className="font-bold text-sm">{n.title}</div>
            <div className="text-xs text-gray-600 mt-0.5">{n.body}</div>
            <div className="text-[10px] text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
