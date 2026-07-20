import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { LayoutDashboard, ClipboardList, Users, MessageCircle, Ticket, Package, Wrench, LogOut, Trash2, Plus, Image as ImageIcon, HelpCircle, Star, Phone, Gift, MapPin, User as UserIcon } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { toast } from "sonner";

const TABS = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "orders", label: "Orders", icon: ClipboardList },
  { key: "users", label: "Users", icon: Users },
  { key: "techs", label: "Technicians", icon: Wrench },
  { key: "chats", label: "Chats", icon: MessageCircle },
  { key: "coupons", label: "Coupons", icon: Ticket },
  { key: "catalog", label: "Catalog", icon: Package },
  { key: "banners", label: "Banners", icon: ImageIcon },
  { key: "faqs", label: "FAQs", icon: HelpCircle },
  { key: "reviews", label: "Reviews", icon: Star },
  { key: "referrals", label: "Referrals", icon: Gift },
  { key: "contact", label: "Contact", icon: Phone },
];

function readImage(file) { return new Promise(res => { const r = new FileReader(); r.onload = e => res(e.target.result); r.readAsDataURL(file); }); }

export default function Admin() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState("dashboard");
  useEffect(() => { if (user && user.role !== "admin") nav("/"); }, [user, nav]);
  if (!user) return null;
  return (
    <div className="min-h-screen bg-[#FFF8EC]">
      <div className="dark-hero text-white px-4 py-6 sticky top-0 z-30">
        <div className="flex justify-between items-center">
          <div><div className="text-xs opacity-70">Admin Panel</div><h1 className="text-2xl font-black">Hi, {user.name}</h1></div>
          <button onClick={()=>{logout(); nav("/auth");}} data-testid="admin-logout" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><LogOut size={16}/></button>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {TABS.map(t => {
            const Icon = t.icon;
            return <button key={t.key} data-testid={`admin-tab-${t.key}`} onClick={()=>setTab(t.key)} className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-black whitespace-nowrap ${tab===t.key ? "bg-gradient-to-r from-[#FF6A00] to-[#FFC107] text-[#111]" : "bg-white/10 text-white/80"}`}><Icon size={14}/> {t.label}</button>;
          })}
        </div>
      </div>
      <div className="p-4">
        {tab === "dashboard" && <Dashboard/>}
        {tab === "orders" && <OrdersAdmin/>}
        {tab === "users" && <UsersAdmin/>}
        {tab === "techs" && <TechsAdmin/>}
        {tab === "chats" && <ChatsAdmin/>}
        {tab === "coupons" && <CouponsAdmin/>}
        {tab === "catalog" && <CatalogAdmin/>}
        {tab === "banners" && <BannersAdmin/>}
        {tab === "faqs" && <FAQsAdmin/>}
        {tab === "reviews" && <ReviewsAdmin/>}
        {tab === "referrals" && <ReferralsAdmin/>}
        {tab === "contact" && <ContactAdmin/>}
      </div>
    </div>
  );
}

function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/admin/stats").then(r => setS(r.data)); }, []);
  if (!s) return <div>Loading...</div>;
  const data = s.recent.slice(0, 7).reverse().map((o, i) => ({ name: `#${i+1}`, revenue: o.total || 0 }));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Total orders" value={s.total_orders} color="from-[#FF6A00] to-[#FFC107]"/>
        <Stat label="Revenue" value={`₹${s.revenue}`} color="from-[#111] to-[#333]"/>
        <Stat label="Completed" value={s.completed} color="from-emerald-500 to-teal-500"/>
        <Stat label="Pending" value={s.pending} color="from-yellow-500 to-orange-400"/>
        <Stat label="Users" value={s.users} color="from-pink-500 to-rose-500"/>
        <Stat label="Technicians" value={s.technicians} color="from-purple-500 to-indigo-500"/>
      </div>
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-3">Recent order revenue</div>
        <div style={{width:"100%", height:200}}>
          <ResponsiveContainer>
            <BarChart data={data}>
              <XAxis dataKey="name" fontSize={10}/><YAxis fontSize={10}/><Tooltip/>
              <Bar dataKey="revenue" fill="#FF6A00" radius={[6,6,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className={`rounded-2xl p-4 text-white bg-gradient-to-r ${color} shadow-sm`}>
      <div className="text-xs opacity-90">{label}</div>
      <div className="text-2xl font-black mt-1">{value}</div>
    </div>
  );
}

function OrdersAdmin() {
  const [orders, setOrders] = useState([]);
  const [techs, setTechs] = useState([]);
  const load = async () => {
    const [o, t] = await Promise.all([api.get("/orders"), api.get("/admin/technicians")]);
    setOrders(o.data); setTechs(t.data);
  };
  useEffect(() => { load(); }, []);
  const upd = async (id, body) => { await api.patch(`/orders/${id}`, body); load(); toast.success("Updated"); };
  return (
    <div className="space-y-3">
      {orders.map(o => (
        <div key={o.id} className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex justify-between"><div><div className="font-black">#{o.id.slice(0,8)}</div><div className="text-xs text-gray-500 capitalize">{o.type} · ₹{o.total} · {new Date(o.created_at).toLocaleString()}</div></div><span className="bg-yellow-100 text-yellow-800 text-xs rounded-full px-2 py-1 font-black capitalize">{o.status}</span></div>
          <div className="mt-2 bg-[#FFF8EC] rounded-xl p-3 space-y-1 text-xs">
            <div className="flex items-center gap-1.5"><UserIcon size={12} className="text-[#FF6A00]"/><b>{o.customer_name}</b> <span className="text-gray-500">· {o.user_email}</span></div>
            {o.customer_phone && <a href={`tel:${o.customer_phone}`} className="flex items-center gap-1.5"><Phone size={12} className="text-emerald-500"/>{o.customer_phone}</a>}
            {o.address && <div className="flex items-start gap-1.5"><MapPin size={12} className="text-blue-500 mt-0.5 flex-shrink-0"/><span>{o.address.line1}, {o.address.city} - {o.address.pincode}</span></div>}
            <div className="text-[10px] uppercase tracking-wide font-bold text-gray-500 mt-1">Payment: {o.payment_method === "prepaid" ? "Prepaid ✓" : `COD · ₹${o.advance_paid} paid, ₹${o.amount_due} due`}</div>
            {o.items?.[0]?.model_name && <div className="text-[11px]">📱 <b>{o.items[0].model_name}</b> — {o.items[0].issue_name}</div>}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <select data-testid={`admin-status-${o.id}`} value={o.status} onChange={(e)=>upd(o.id, { status: e.target.value })} className="bg-[#FFF3D9] rounded-xl px-2 py-2 outline-none font-semibold">
              <option value="pending">pending</option><option value="assigned">assigned</option><option value="in_progress">in_progress</option><option value="completed">completed</option><option value="cancelled">cancelled</option>
            </select>
            <select data-testid={`admin-tech-${o.id}`} value={o.technician_id || ""} onChange={(e)=>upd(o.id, { technician_id: e.target.value })} className="bg-[#FFF3D9] rounded-xl px-2 py-2 outline-none">
              <option value="">Assign technician</option>
              {techs.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input placeholder="Assigned slot" defaultValue={o.assigned_slot || ""} onBlur={(e)=> e.target.value !== (o.assigned_slot||"") && upd(o.id, { assigned_slot: e.target.value })} data-testid={`admin-slot-${o.id}`} className="col-span-2 bg-[#FFF3D9] rounded-xl px-2 py-2 outline-none"/>
          </div>
        </div>
      ))}
    </div>
  );
}

function UsersAdmin() {
  const [users, setUsers] = useState([]);
  useEffect(() => { api.get("/admin/users").then(r => setUsers(r.data)); }, []);
  return <div className="space-y-2">{users.map(u => <div key={u.id} className="bg-white rounded-2xl p-3 shadow-sm flex justify-between"><div><div className="font-bold text-sm">{u.name}</div><div className="text-xs text-gray-500">{u.email}{u.phone ? ` · ${u.phone}` : ""}</div></div><span className="text-xs bg-gradient-to-r from-[#FF6A00] to-[#FFC107] text-[#111] rounded-full px-2 py-1 font-black capitalize">{u.role}</span></div>)}</div>;
}

function TechsAdmin() {
  const [techs, setTechs] = useState([]);
  const [f, setF] = useState({ email: "", password: "", name: "", phone: "" });
  const load = async () => setTechs((await api.get("/admin/technicians")).data);
  useEffect(() => { load(); }, []);
  const create = async () => { try { await api.post("/admin/technicians", f); setF({ email: "", password: "", name: "", phone: "" }); load(); toast.success("Created"); } catch(e){ toast.error(e.response?.data?.detail); }};
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
        <div className="text-xs uppercase font-black text-gray-500">Add technician</div>
        <input data-testid="tech-name" placeholder="Name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input data-testid="tech-email" placeholder="Email" value={f.email} onChange={(e)=>setF({...f, email: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input data-testid="tech-password" placeholder="Password" value={f.password} onChange={(e)=>setF({...f, password: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input placeholder="Phone" value={f.phone} onChange={(e)=>setF({...f, phone: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <button data-testid="tech-add" onClick={create} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Create</button>
      </div>
      {techs.map(t => <div key={t.id} className="bg-white rounded-2xl p-3 shadow-sm"><div className="font-bold text-sm">{t.name}</div><div className="text-xs text-gray-500">{t.email} · {t.phone || "-"}</div></div>)}
    </div>
  );
}

function ChatsAdmin() {
  const [sessions, setSessions] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const loadSess = async () => setSessions((await api.get("/chat/sessions")).data);
  useEffect(() => { loadSess(); const t = setInterval(loadSess, 4000); return () => clearInterval(t); }, []);
  useEffect(() => { if(!active) return; const load = async()=>setMessages((await api.get(`/chat/session/${active}`)).data.messages); load(); const t=setInterval(load,3000); return()=>clearInterval(t);}, [active]);
  const send = async () => { if(!text.trim()) return; await api.post("/chat/message", { session_id: active, text }); setText(""); };
  const end = async () => { await api.post(`/chat/session/${active}/end`); setActive(null); loadSess(); };
  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="col-span-1 space-y-2 max-h-[70vh] overflow-y-auto">
        {sessions.map(s => (
          <button key={s.id} data-testid={`chat-sess-${s.id}`} onClick={()=>setActive(s.id)} className={`w-full text-left rounded-2xl p-3 shadow-sm text-xs ${active===s.id ? "bg-orange-100" : "bg-white"}`}>
            <div className="font-bold truncate">{s.user_name}</div><div className="text-gray-500 truncate">{s.user_email}</div>
            <div className="text-[10px] mt-1 capitalize">{s.status}</div>
          </button>
        ))}
      </div>
      <div className="col-span-2 bg-white rounded-2xl p-3 shadow-sm min-h-[300px]">
        {!active && <div className="text-center text-gray-400 py-16 text-sm">Select a chat</div>}
        {active && (
          <>
            <div className="flex justify-between items-center mb-3"><div className="font-bold text-sm">Chat</div><button onClick={end} data-testid="chat-end" className="text-red-500 text-xs">End</button></div>
            <div className="max-h-[50vh] overflow-y-auto space-y-2">
              {messages.map(m => <div key={m.id} className={`text-xs rounded-2xl p-2 max-w-[80%] ${m.sender_role==="admin" ? "bg-gradient-to-r from-[#FF6A00] to-[#FFC107] text-[#111] ml-auto font-semibold" : "bg-gray-100"}`}>{m.text}</div>)}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={text} onChange={(e)=>setText(e.target.value)} onKeyDown={(e)=>e.key==="Enter"&&send()} data-testid="admin-chat-input" className="flex-1 bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none" placeholder="Reply..."/>
              <button onClick={send} className="bg-[#111] text-white rounded-xl px-3 text-sm font-bold">Send</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CouponsAdmin() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ code: "", discount_type: "percent", value: 10, min_order: 0, max_discount: 500, active: true });
  const load = async () => setItems((await api.get("/coupons")).data);
  useEffect(() => { load(); }, []);
  const create = async () => { try{ await api.post("/coupons", f); load(); toast.success("Created"); } catch(e){ toast.error(e.response?.data?.detail); }};
  const del = async (id) => { await api.delete(`/coupons/${id}`); load(); };
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
        <div className="text-xs uppercase font-black text-gray-500">New coupon</div>
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Code" data-testid="coupon-code" value={f.code} onChange={(e)=>setF({...f, code: e.target.value.toUpperCase()})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
          <select value={f.discount_type} onChange={(e)=>setF({...f, discount_type: e.target.value})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"><option value="flat">Flat</option><option value="percent">Percent</option></select>
          <input type="number" placeholder="Value" value={f.value} onChange={(e)=>setF({...f, value: Number(e.target.value)})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
          <input type="number" placeholder="Min order" value={f.min_order} onChange={(e)=>setF({...f, min_order: Number(e.target.value)})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        </div>
        <button data-testid="coupon-create" onClick={create} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Create</button>
      </div>
      {items.map(c => <div key={c.id} className="bg-white rounded-2xl p-3 shadow-sm flex justify-between items-center"><div><div className="font-black">{c.code}</div><div className="text-xs text-gray-500">{c.discount_type==="flat"?`Flat ₹${c.value}`:`${c.value}%`} · min ₹{c.min_order}</div></div><button onClick={()=>del(c.id)} className="text-red-500"><Trash2 size={16}/></button></div>)}
    </div>
  );
}

function CatalogAdmin() {
  const [sub, setSub] = useState("brands");
  return (
    <div>
      <div className="flex gap-2 mb-3 overflow-x-auto no-scrollbar">
        {["brands","models","issues","products"].map(s => <button key={s} onClick={()=>setSub(s)} data-testid={`cat-tab-${s}`} className={`text-xs rounded-full px-3 py-1.5 font-black capitalize whitespace-nowrap ${sub===s ? "bg-[#111] text-white" : "bg-white border border-gray-200"}`}>{s}</button>)}
      </div>
      {sub === "brands" && <BrandCrud/>}
      {sub === "models" && <ModelCrud/>}
      {sub === "issues" && <IssueCrud/>}
      {sub === "products" && <ProductCrud/>}
    </div>
  );
}

function BrandCrud() {
  const [items, setItems] = useState([]); const [f, setF] = useState({ name: "", logo: null });
  const load = async () => setItems((await api.get("/brands")).data);
  useEffect(() => { load(); }, []);
  return (<div className="space-y-3">
    <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
      <input placeholder="Brand name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input type="file" accept="image/*" onChange={async(e)=>e.target.files[0] && setF({...f, logo: await readImage(e.target.files[0])})} className="text-xs"/>
      <button onClick={async()=>{await api.post("/brands", {...f, order: items.length}); setF({name:"",logo:null}); load();}} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Add brand</button>
    </div>
    <div className="grid grid-cols-3 gap-2">{items.map(b => <div key={b.id} className="bg-white rounded-2xl p-2 shadow-sm text-center text-xs">{b.logo && <img src={b.logo} className="w-12 h-12 mx-auto rounded-xl object-cover"/>}<div className="font-bold mt-1">{b.name}</div><button onClick={async()=>{await api.delete(`/brands/${b.id}`); load();}} className="text-red-500 text-[10px]">Delete</button></div>)}</div>
  </div>);
}

function ModelCrud() {
  const [items, setItems] = useState([]); const [brands, setBrands] = useState([]); const [f, setF] = useState({ brand_id: "", name: "" });
  const load = async () => { setItems((await api.get("/models")).data); setBrands((await api.get("/brands")).data); };
  useEffect(() => { load(); }, []);
  return (<div className="space-y-2">
    <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
      <select value={f.brand_id} onChange={(e)=>setF({...f, brand_id: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"><option value="">Brand</option>{brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
      <input placeholder="Model name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <button onClick={async()=>{await api.post("/models", f); setF({brand_id: f.brand_id, name: ""}); load();}} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Add model</button>
    </div>
    <div className="max-h-96 overflow-y-auto space-y-1">{items.map(m => <div key={m.id} className="bg-white rounded-xl p-2 text-xs shadow-sm flex justify-between"><span>{brands.find(b=>b.id===m.brand_id)?.name} — {m.name}</span><button onClick={async()=>{await api.delete(`/models/${m.id}`); load();}} className="text-red-500">×</button></div>)}</div>
  </div>);
}

function IssueCrud() {
  const [items, setItems] = useState([]); const [f, setF] = useState({ name: "", description: "", icon: "monitor", base_price: 1499 });
  const load = async () => setItems((await api.get("/issues")).data);
  useEffect(() => { load(); }, []);
  return (<div className="space-y-2">
    <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
      <input placeholder="Name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input placeholder="Description" value={f.description} onChange={(e)=>setF({...f, description: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input type="number" placeholder="Base price" value={f.base_price} onChange={(e)=>setF({...f, base_price: Number(e.target.value)})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <button onClick={async()=>{await api.post("/issues", f); setF({...f, name: "", description: ""}); load();}} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Add issue</button>
    </div>
    {items.map(i => <div key={i.id} className="bg-white rounded-xl p-2 text-xs shadow-sm flex justify-between"><span>{i.name} · ₹{i.base_price}</span><button onClick={async()=>{await api.delete(`/issues/${i.id}`); load();}} className="text-red-500">×</button></div>)}
  </div>);
}

function ProductCrud() {
  const [items, setItems] = useState([]); const [f, setF] = useState({ name: "", category: "", price: 0, mrp: 0, description: "", images: [], stock: 10 });
  const load = async () => setItems((await api.get("/products")).data);
  useEffect(() => { load(); }, []);
  return (<div className="space-y-2">
    <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
      <input placeholder="Name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input placeholder="Category" value={f.category} onChange={(e)=>setF({...f, category: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <div className="grid grid-cols-2 gap-2">
        <input type="number" placeholder="Price" value={f.price} onChange={(e)=>setF({...f, price: Number(e.target.value)})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input type="number" placeholder="MRP" value={f.mrp} onChange={(e)=>setF({...f, mrp: Number(e.target.value)})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      </div>
      <input placeholder="Description" value={f.description} onChange={(e)=>setF({...f, description: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input type="file" accept="image/*" onChange={async(e)=>e.target.files[0] && setF({...f, images: [await readImage(e.target.files[0])]})} className="text-xs"/>
      <button onClick={async()=>{await api.post("/products", f); setF({name:"",category:"",price:0,mrp:0,description:"",images:[],stock:10}); load();}} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Add product</button>
    </div>
    <div className="grid grid-cols-2 gap-2">{items.map(p => <div key={p.id} className="bg-white rounded-2xl p-2 shadow-sm text-xs">{p.images?.[0] && <img src={p.images[0]} className="w-full aspect-square rounded-xl object-cover"/>}<div className="font-bold mt-1 truncate">{p.name}</div><div className="text-[#FF6A00] font-black">₹{p.price}</div><button onClick={async()=>{await api.delete(`/products/${p.id}`); load();}} className="text-red-500 text-[10px]">Delete</button></div>)}</div>
  </div>);
}

function BannersAdmin() {
  const [items, setItems] = useState([]);
  const [f, setF] = useState({ title: "", subtitle: "", image: "", cta_text: "Book Now", cta_link: "/repair", gradient: "from-[#FF6A00] via-[#FF4B1F] to-[#FFC107]", order: 0, active: true });
  const load = async () => setItems((await api.get("/banners/all")).data);
  useEffect(() => { load(); }, []);
  const create = async () => { await api.post("/banners", f); setF({...f, title: "", subtitle: ""}); load(); toast.success("Added"); };
  const del = async (id) => { await api.delete(`/banners/${id}`); load(); };
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
        <div className="text-xs uppercase font-black text-gray-500">New banner</div>
        <input placeholder="Title" data-testid="banner-title" value={f.title} onChange={(e)=>setF({...f, title: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input placeholder="Subtitle" value={f.subtitle} onChange={(e)=>setF({...f, subtitle: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="CTA text" value={f.cta_text} onChange={(e)=>setF({...f, cta_text: e.target.value})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
          <select value={f.cta_link} onChange={(e)=>setF({...f, cta_link: e.target.value})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"><option value="/repair">/repair</option><option value="/shop">/shop</option><option value="/profile/refer">/profile/refer</option><option value="/profile/coupons">/profile/coupons</option></select>
        </div>
        <select value={f.gradient} onChange={(e)=>setF({...f, gradient: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none">
          <option value="from-[#FF6A00] via-[#FF4B1F] to-[#FFC107]">Orange-Yellow</option>
          <option value="from-[#111] via-[#FF4B1F] to-[#FFC107]">Black-Orange</option>
          <option value="from-[#4A7BFF] via-[#7C5CFF] to-[#FF6A00]">Blue-Purple-Orange</option>
          <option value="from-emerald-500 to-teal-500">Emerald</option>
        </select>
        <input type="file" accept="image/*" onChange={async(e)=>e.target.files[0] && setF({...f, image: await readImage(e.target.files[0])})} className="text-xs"/>
        <button data-testid="banner-add" onClick={create} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Add banner</button>
      </div>
      {items.map(b => (
        <div key={b.id} className={`rounded-2xl p-4 text-white bg-gradient-to-r ${b.gradient} shadow-sm relative`}>
          <div className="font-black text-lg pr-24">{b.title}</div>
          <div className="text-xs opacity-90 pr-24">{b.subtitle}</div>
          <div className="text-[10px] mt-1 opacity-70">CTA: {b.cta_text} → {b.cta_link}</div>
          <button onClick={()=>del(b.id)} className="absolute top-3 right-3 bg-white/20 rounded-full p-2"><Trash2 size={14}/></button>
        </div>
      ))}
    </div>
  );
}

function FAQsAdmin() {
  const [items, setItems] = useState([]); const [f, setF] = useState({ question: "", answer: "", order: 0 });
  const load = async () => setItems((await api.get("/faqs")).data);
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
        <input data-testid="faq-q" placeholder="Question" value={f.question} onChange={(e)=>setF({...f, question: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <textarea data-testid="faq-a" placeholder="Answer" rows="3" value={f.answer} onChange={(e)=>setF({...f, answer: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <button data-testid="faq-add" onClick={async()=>{await api.post("/faqs", f); setF({question:"",answer:"",order:0}); load(); toast.success("Added");}} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Add FAQ</button>
      </div>
      {items.map(x => (
        <div key={x.id} className="bg-white rounded-2xl p-3 shadow-sm flex justify-between">
          <div className="flex-1 pr-2"><div className="font-bold text-sm">{x.question}</div><div className="text-xs text-gray-500 mt-1">{x.answer}</div></div>
          <button onClick={async()=>{await api.delete(`/faqs/${x.id}`); load();}} className="text-red-500"><Trash2 size={16}/></button>
        </div>
      ))}
    </div>
  );
}

function ReviewsAdmin() {
  const [items, setItems] = useState([]); const [f, setF] = useState({ name: "", rating: 5, text: "", city: "Jammu" });
  const load = async () => setItems((await api.get("/reviews")).data);
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
        <input placeholder="Name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" min="1" max="5" placeholder="Rating" value={f.rating} onChange={(e)=>setF({...f, rating: Number(e.target.value)})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
          <input placeholder="City" value={f.city} onChange={(e)=>setF({...f, city: e.target.value})} className="bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        </div>
        <textarea placeholder="Review text" rows="3" value={f.text} onChange={(e)=>setF({...f, text: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
        <button onClick={async()=>{await api.post("/reviews", f); setF({name:"",rating:5,text:"",city:"Jammu"}); load(); toast.success("Added");}} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Add review</button>
      </div>
      {items.map(x => (
        <div key={x.id} className="bg-white rounded-2xl p-3 shadow-sm flex justify-between">
          <div><div className="font-bold text-sm">{x.name} <span className="text-yellow-500">{"★".repeat(x.rating)}</span></div><div className="text-xs text-gray-500">{x.text}</div></div>
          <button onClick={async()=>{await api.delete(`/reviews/${x.id}`); load();}} className="text-red-500"><Trash2 size={16}/></button>
        </div>
      ))}
    </div>
  );
}

function ReferralsAdmin() {
  const [items, setItems] = useState([]);
  const [amt, setAmt] = useState(100);
  const load = async () => setItems((await api.get("/admin/referrals")).data);
  useEffect(() => { load(); }, []);
  const reward = async (id) => { try { await api.post(`/admin/referrals/${id}/reward`, { amount: amt }); load(); toast.success(`₹${amt} credited`); } catch(e){ toast.error(e.response?.data?.detail); }};
  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl p-3 shadow-sm flex items-center gap-2">
        <span className="text-xs font-bold">Manual reward amount:</span>
        <input type="number" value={amt} onChange={(e)=>setAmt(Number(e.target.value))} className="flex-1 bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      </div>
      {items.map(r => (
        <div key={r.id} className="bg-white rounded-2xl p-3 shadow-sm">
          <div className="text-xs"><b>Referrer:</b> {r.referrer}</div>
          <div className="text-xs"><b>Referred:</b> {r.referred}</div>
          <div className="text-[10px] uppercase text-gray-500 font-bold mt-1">Status: {r.status} {r.reward_given ? "· ✅ rewarded" : ""}</div>
          {!r.reward_given && <button onClick={()=>reward(r.id)} className="mt-2 w-full bg-gradient-to-r from-[#FF6A00] to-[#FFC107] text-[#111] font-black rounded-xl py-2 text-xs">Give reward</button>}
        </div>
      ))}
      {items.length === 0 && <div className="text-center text-gray-500 py-8 text-sm">No referrals yet</div>}
    </div>
  );
}

function ContactAdmin() {
  const [f, setF] = useState({ phone: "", email: "", whatsapp: "", address: "", hero_tagline: "", referral_reward: 100 });
  const load = async () => { const { data } = await api.get("/site-config"); setF(data); };
  useEffect(() => { load(); }, []);
  const save = async () => { await api.put("/site-config", f); toast.success("Saved"); };
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
      <div className="text-xs uppercase font-black text-gray-500 mb-2">Site contact & config</div>
      <label className="text-xs font-semibold text-gray-500">Phone</label>
      <input data-testid="cfg-phone" value={f.phone} onChange={(e)=>setF({...f, phone: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <label className="text-xs font-semibold text-gray-500">Email</label>
      <input data-testid="cfg-email" value={f.email} onChange={(e)=>setF({...f, email: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <label className="text-xs font-semibold text-gray-500">WhatsApp (include country code)</label>
      <input data-testid="cfg-whatsapp" value={f.whatsapp} onChange={(e)=>setF({...f, whatsapp: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <label className="text-xs font-semibold text-gray-500">Address</label>
      <input value={f.address} onChange={(e)=>setF({...f, address: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <label className="text-xs font-semibold text-gray-500">Hero tagline</label>
      <input value={f.hero_tagline || ""} onChange={(e)=>setF({...f, hero_tagline: e.target.value})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <label className="text-xs font-semibold text-gray-500">Auto referral reward (₹)</label>
      <input type="number" value={f.referral_reward} onChange={(e)=>setF({...f, referral_reward: Number(e.target.value)})} className="w-full bg-[#FFF3D9] rounded-xl px-3 py-2 text-sm outline-none"/>
      <button data-testid="cfg-save" onClick={save} className="w-full bg-[#111] text-white rounded-xl py-2 text-sm font-black">Save</button>
    </div>
  );
}
