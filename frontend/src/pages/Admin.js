import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { LayoutDashboard, ClipboardList, Users, MessageCircle, Ticket, Package, Wrench, LogOut, Trash2, Plus } from "lucide-react";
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
];

export default function Admin() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState("dashboard");

  useEffect(() => {
    if (user && user.role !== "admin") nav("/");
  }, [user, nav]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#F5F6FA]">
      <div className="dark-hero text-white px-4 py-6">
        <div className="flex justify-between items-center">
          <div><div className="text-xs opacity-70">Admin Panel</div><h1 className="text-2xl font-black">Hi, {user.name}</h1></div>
          <button onClick={()=>{logout(); nav("/auth");}} data-testid="admin-logout" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><LogOut size={16}/></button>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {TABS.map(t => {
            const Icon = t.icon;
            return <button key={t.key} data-testid={`admin-tab-${t.key}`} onClick={()=>setTab(t.key)} className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap ${tab===t.key ? "bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white" : "bg-white/10 text-white/80"}`}><Icon size={14}/> {t.label}</button>;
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
        <Stat label="Total orders" value={s.total_orders} color="from-[#FF4B1F] to-[#FF6B35]"/>
        <Stat label="Revenue" value={`₹${s.revenue}`} color="from-[#4A7BFF] to-[#7C5CFF]"/>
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
              <Bar dataKey="revenue" fill="#FF4B1F" radius={[6,6,0,0]}/>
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
          <div className="flex justify-between"><div><div className="font-black">#{o.id.slice(0,8)}</div><div className="text-xs text-gray-500 capitalize">{o.type} · ₹{o.total} · {o.user_email}</div></div><span className="bg-yellow-100 text-yellow-800 text-xs rounded-full px-2 py-1 font-semibold capitalize">{o.status}</span></div>
          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <select data-testid={`admin-status-${o.id}`} value={o.status} onChange={(e)=>upd(o.id, { status: e.target.value })} className="bg-[#F5F6FA] rounded-xl px-2 py-2 outline-none">
              <option value="pending">pending</option><option value="assigned">assigned</option><option value="in_progress">in_progress</option><option value="completed">completed</option><option value="cancelled">cancelled</option>
            </select>
            <select data-testid={`admin-tech-${o.id}`} value={o.technician_id || ""} onChange={(e)=>upd(o.id, { technician_id: e.target.value })} className="bg-[#F5F6FA] rounded-xl px-2 py-2 outline-none">
              <option value="">Assign technician</option>
              {techs.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input placeholder="Assigned slot" defaultValue={o.assigned_slot || ""} onBlur={(e)=> e.target.value !== (o.assigned_slot||"") && upd(o.id, { assigned_slot: e.target.value })} data-testid={`admin-slot-${o.id}`} className="col-span-2 bg-[#F5F6FA] rounded-xl px-2 py-2 outline-none"/>
          </div>
        </div>
      ))}
    </div>
  );
}

function UsersAdmin() {
  const [users, setUsers] = useState([]);
  useEffect(() => { api.get("/admin/users").then(r => setUsers(r.data)); }, []);
  return <div className="space-y-2">{users.map(u => <div key={u.id} className="bg-white rounded-2xl p-3 shadow-sm flex justify-between"><div><div className="font-bold text-sm">{u.name}</div><div className="text-xs text-gray-500">{u.email}</div></div><span className="text-xs bg-gray-100 rounded-full px-2 py-1 font-semibold capitalize">{u.role}</span></div>)}</div>;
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
        <div className="text-xs uppercase font-semibold text-gray-500">Add technician</div>
        <input data-testid="tech-name" placeholder="Name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input data-testid="tech-email" placeholder="Email" value={f.email} onChange={(e)=>setF({...f, email: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input data-testid="tech-password" placeholder="Password" value={f.password} onChange={(e)=>setF({...f, password: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input placeholder="Phone" value={f.phone} onChange={(e)=>setF({...f, phone: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
        <button data-testid="tech-add" onClick={create} className="w-full bg-black text-white rounded-xl py-2 text-sm font-bold">Create</button>
      </div>
      {techs.map(t => <div key={t.id} className="bg-white rounded-2xl p-3 shadow-sm"><div className="font-bold text-sm">{t.name}</div><div className="text-xs text-gray-500">{t.email} · {t.phone}</div></div>)}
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
              {messages.map(m => <div key={m.id} className={`text-xs rounded-2xl p-2 max-w-[80%] ${m.sender_role==="admin" ? "bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white ml-auto" : "bg-gray-100"}`}>{m.text}</div>)}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={text} onChange={(e)=>setText(e.target.value)} onKeyDown={(e)=>e.key==="Enter"&&send()} data-testid="admin-chat-input" className="flex-1 bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none" placeholder="Reply..."/>
              <button onClick={send} className="bg-black text-white rounded-xl px-3 text-sm font-bold">Send</button>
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
        <div className="text-xs uppercase font-semibold text-gray-500">New coupon</div>
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Code" data-testid="coupon-code" value={f.code} onChange={(e)=>setF({...f, code: e.target.value.toUpperCase()})} className="bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
          <select value={f.discount_type} onChange={(e)=>setF({...f, discount_type: e.target.value})} className="bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"><option value="flat">Flat</option><option value="percent">Percent</option></select>
          <input type="number" placeholder="Value" value={f.value} onChange={(e)=>setF({...f, value: Number(e.target.value)})} className="bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
          <input type="number" placeholder="Min order" value={f.min_order} onChange={(e)=>setF({...f, min_order: Number(e.target.value)})} className="bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
        </div>
        <button data-testid="coupon-create" onClick={create} className="w-full bg-black text-white rounded-xl py-2 text-sm font-bold">Create</button>
      </div>
      {items.map(c => <div key={c.id} className="bg-white rounded-2xl p-3 shadow-sm flex justify-between items-center"><div><div className="font-bold">{c.code}</div><div className="text-xs text-gray-500">{c.discount_type==="flat"?`Flat ₹${c.value}`:`${c.value}%`} · min ₹{c.min_order}</div></div><button onClick={()=>del(c.id)} className="text-red-500"><Trash2 size={16}/></button></div>)}
    </div>
  );
}

function CatalogAdmin() {
  const [sub, setSub] = useState("brands");
  return (
    <div>
      <div className="flex gap-2 mb-3">
        {["brands","models","issues","products"].map(s => <button key={s} onClick={()=>setSub(s)} data-testid={`cat-tab-${s}`} className={`text-xs rounded-full px-3 py-1.5 font-semibold capitalize ${sub===s ? "bg-black text-white" : "bg-white border border-gray-200"}`}>{s}</button>)}
      </div>
      {sub === "brands" && <BrandCrud/>}
      {sub === "models" && <ModelCrud/>}
      {sub === "issues" && <IssueCrud/>}
      {sub === "products" && <ProductCrud/>}
    </div>
  );
}

function readImage(file) { return new Promise(res => { const r = new FileReader(); r.onload = e => res(e.target.result); r.readAsDataURL(file); }); }

function BrandCrud() {
  const [items, setItems] = useState([]); const [f, setF] = useState({ name: "", logo: null });
  const load = async () => setItems((await api.get("/brands")).data);
  useEffect(() => { load(); }, []);
  return (<div className="space-y-3">
    <div className="bg-white rounded-2xl p-3 shadow-sm space-y-2">
      <input placeholder="Brand name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input type="file" accept="image/*" onChange={async(e)=>e.target.files[0] && setF({...f, logo: await readImage(e.target.files[0])})} className="text-xs"/>
      <button onClick={async()=>{await api.post("/brands", {...f, order: items.length}); setF({name:"",logo:null}); load();}} className="w-full bg-black text-white rounded-xl py-2 text-sm font-bold">Add brand</button>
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
      <select value={f.brand_id} onChange={(e)=>setF({...f, brand_id: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"><option value="">Brand</option>{brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
      <input placeholder="Model name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <button onClick={async()=>{await api.post("/models", f); setF({brand_id: f.brand_id, name: ""}); load();}} className="w-full bg-black text-white rounded-xl py-2 text-sm font-bold">Add model</button>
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
      <input placeholder="Name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input placeholder="Description" value={f.description} onChange={(e)=>setF({...f, description: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input type="number" placeholder="Base price" value={f.base_price} onChange={(e)=>setF({...f, base_price: Number(e.target.value)})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <button onClick={async()=>{await api.post("/issues", f); setF({...f, name: "", description: ""}); load();}} className="w-full bg-black text-white rounded-xl py-2 text-sm font-bold">Add issue</button>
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
      <input placeholder="Name" value={f.name} onChange={(e)=>setF({...f, name: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input placeholder="Category" value={f.category} onChange={(e)=>setF({...f, category: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <div className="grid grid-cols-2 gap-2">
        <input type="number" placeholder="Price" value={f.price} onChange={(e)=>setF({...f, price: Number(e.target.value)})} className="bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
        <input type="number" placeholder="MRP" value={f.mrp} onChange={(e)=>setF({...f, mrp: Number(e.target.value)})} className="bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      </div>
      <input placeholder="Description" value={f.description} onChange={(e)=>setF({...f, description: e.target.value})} className="w-full bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
      <input type="file" accept="image/*" onChange={async(e)=>e.target.files[0] && setF({...f, images: [await readImage(e.target.files[0])]})} className="text-xs"/>
      <button onClick={async()=>{await api.post("/products", f); setF({name:"",category:"",price:0,mrp:0,description:"",images:[],stock:10}); load();}} className="w-full bg-black text-white rounded-xl py-2 text-sm font-bold">Add product</button>
    </div>
    <div className="grid grid-cols-2 gap-2">{items.map(p => <div key={p.id} className="bg-white rounded-2xl p-2 shadow-sm text-xs">{p.images?.[0] && <img src={p.images[0]} className="w-full aspect-square rounded-xl object-cover"/>}<div className="font-bold mt-1 truncate">{p.name}</div><div className="text-[#FF4B1F] font-black">₹{p.price}</div><button onClick={async()=>{await api.delete(`/products/${p.id}`); load();}} className="text-red-500 text-[10px]">Delete</button></div>)}</div>
  </div>);
}
