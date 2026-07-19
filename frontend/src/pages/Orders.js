import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { Clock, MapPin, Phone, ArrowLeft, CheckCircle2 } from "lucide-react";

export function OrdersList() {
  const [orders, setOrders] = useState([]);
  const nav = useNavigate();
  useEffect(() => { api.get("/orders").then(r => setOrders(r.data)); }, []);
  return (
    <div>
      <div className="hero-grad text-white pt-8 pb-10 px-4 rounded-b-[28px]">
        <h1 className="text-3xl font-black">My Orders</h1>
        <p className="text-xs opacity-85 mt-1">Track your repair & shop orders</p>
      </div>
      <div className="px-4 mt-4 space-y-2">
        {orders.length === 0 && <div className="text-center py-16 text-gray-500">No orders yet</div>}
        {orders.map(o => (
          <button key={o.id} data-testid={`orders-item-${o.id}`} onClick={() => nav(`/orders/${o.id}`)} className="w-full bg-white rounded-2xl p-4 flex items-center gap-3 shadow-sm text-left active:scale-98">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white flex items-center justify-center"><Clock size={18}/></div>
            <div className="flex-1">
              <div className="font-bold">#{o.id.slice(0,8)}</div>
              <div className="text-xs text-gray-500 capitalize">{o.type} · {o.items.length} item(s) · ₹{o.total}</div>
              <div className="text-[11px] text-gray-400 mt-0.5">{new Date(o.created_at).toLocaleString()}</div>
            </div>
            <span className={`text-xs rounded-full px-2.5 py-1 font-semibold capitalize ${o.status==="completed" ? "bg-emerald-100 text-emerald-700" : o.status==="cancelled" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-800"}`}>{o.status}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [order, setOrder] = useState(null);
  const [address, setAddress] = useState(null);
  const [tech, setTech] = useState(null);
  useEffect(() => {
    (async () => {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data);
      if (data.address_id) {
        try { const a = await api.get("/addresses"); setAddress(a.data.find(x=>x.id===data.address_id)); } catch {}
      }
      if (data.technician_id) {
        try { const u = await api.get("/admin/users"); setTech(u.data.find(x=>x.id===data.technician_id)); } catch {}
      }
    })();
  }, [id]);

  if (!order) return <div className="p-6">Loading...</div>;
  const steps = ["pending", "assigned", "in_progress", "completed"];
  const idx = steps.indexOf(order.status);

  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px]">
        <div className="flex items-center gap-3">
          <button onClick={() => nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button>
          <div>
            <h1 className="text-2xl font-black">Order #{order.id.slice(0,8)}</h1>
            <p className="text-xs opacity-85 capitalize">{order.type} · ₹{order.total}</p>
          </div>
        </div>
      </div>
      <div className="px-4 mt-4 space-y-3">
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-3">Status</div>
          <div className="flex justify-between">
            {steps.map((s, i) => (
              <div key={s} className="flex-1 flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${i<=idx ? "bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white" : "bg-gray-200 text-gray-400"}`}>
                  {i<=idx ? <CheckCircle2 size={16}/> : i+1}
                </div>
                <div className="text-[10px] mt-1 capitalize">{s.replace("_"," ")}</div>
              </div>
            ))}
          </div>
        </div>

        {order.assigned_slot && (
          <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center"><Clock className="text-[#FF4B1F]"/></div>
            <div><div className="text-xs text-gray-500">Confirmed slot</div><div className="font-bold text-sm">{order.assigned_slot}</div></div>
          </div>
        )}
        {order.preferred_slot && !order.assigned_slot && (
          <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center"><Clock className="text-yellow-600"/></div>
            <div><div className="text-xs text-gray-500">Preferred slot (awaiting confirmation)</div><div className="font-bold text-sm">{order.preferred_slot}</div></div>
          </div>
        )}

        {tech && (
          <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white flex items-center justify-center font-bold">{tech.name?.[0]}</div>
            <div className="flex-1"><div className="text-xs text-gray-500">Technician</div><div className="font-bold text-sm">{tech.name}</div></div>
            {tech.phone && <a href={`tel:${tech.phone}`} className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Phone size={16}/></a>}
          </div>
        )}

        {address && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2 flex items-center gap-1"><MapPin size={12}/> Address</div>
            <div className="text-sm font-bold">{address.line1}</div>
            <div className="text-xs text-gray-500">{address.city} - {address.pincode} · {address.phone}</div>
          </div>
        )}

        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">Items</div>
          {order.items.map((it, i) => (
            <div key={i} className="flex justify-between text-sm mb-1">
              <span>{it.model_name ? `${it.model_name} — ${it.issue_name}` : it.name} × {it.quantity || 1}</span>
              <span>₹{it.price * (it.quantity || 1)}</span>
            </div>
          ))}
          <div className="border-t mt-2 pt-2 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-₹{order.discount}</span></div>}
            {order.wallet_used > 0 && <div className="flex justify-between text-blue-600"><span>Wallet</span><span>-₹{order.wallet_used}</span></div>}
            <div className="flex justify-between font-black text-lg mt-1"><span>Total</span><span className="text-[#FF4B1F]">₹{order.total}</span></div>
            {order.payment_method === "cod_advance" && <div className="text-xs text-orange-600 mt-1">Paid ₹{order.advance_paid} · Due ₹{order.amount_due} on completion</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
