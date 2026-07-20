import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { LogOut, Phone, Clock, MapPin, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

export default function Tech() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [orders, setOrders] = useState([]);
  useEffect(() => { if (user && user.role !== "technician") nav("/"); }, [user, nav]);
  const load = async () => setOrders((await api.get("/orders")).data);
  useEffect(() => { load(); }, []);
  const upd = async (id, body) => { await api.patch(`/orders/${id}`, body); load(); toast.success("Updated"); };
  if (!user) return null;
  return (
    <div className="min-h-screen bg-[#FFF8EC]">
      <div className="dark-hero text-white px-4 py-6">
        <div className="flex justify-between items-center">
          <div><div className="text-xs opacity-70">Technician Panel</div><h1 className="text-2xl font-black">Hi, {user.name}</h1></div>
          <button onClick={()=>{logout(); nav("/auth");}} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><LogOut size={16}/></button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="bg-gradient-to-r from-[#FF6A00] to-[#FFC107] rounded-2xl p-3 text-[#111]"><div className="text-xs opacity-70">Total</div><div className="text-xl font-black">{orders.length}</div></div>
          <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs opacity-70">Active</div><div className="text-xl font-black">{orders.filter(o=>["assigned","in_progress"].includes(o.status)).length}</div></div>
          <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs opacity-70">Done</div><div className="text-xl font-black">{orders.filter(o=>o.status==="completed").length}</div></div>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {orders.length === 0 && <div className="text-center py-16 text-gray-500">No assigned orders</div>}
        {orders.map(o => (
          <div key={o.id} className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex justify-between">
              <div><div className="font-black">#{o.id.slice(0,8)}</div><div className="text-xs text-gray-500 capitalize">{o.type} · ₹{o.total}</div></div>
              <span className="bg-yellow-100 text-yellow-800 text-xs rounded-full px-2 py-1 font-black capitalize">{o.status}</span>
            </div>
            {o.items?.[0]?.model_name && <div className="mt-2 text-sm"><b>{o.items[0].model_name}</b> — {o.items[0].issue_name}</div>}
            <div className="mt-2 grid grid-cols-1 gap-1 text-xs bg-[#FFF8EC] rounded-xl p-3">
              <div className="flex items-center gap-1.5"><UserIcon size={12} className="text-[#FF6A00]"/><b>{o.customer_name || "-"}</b></div>
              {o.customer_phone && <a href={`tel:${o.customer_phone}`} className="flex items-center gap-1.5 text-[#111]"><Phone size={12} className="text-emerald-500"/>{o.customer_phone}</a>}
              {o.address && <div className="flex items-start gap-1.5"><MapPin size={12} className="text-blue-500 mt-0.5 flex-shrink-0"/><span>{o.address.line1}, {o.address.city} - {o.address.pincode}</span></div>}
              <div className="flex items-center gap-1.5"><Clock size={12} className="text-yellow-600"/>{o.assigned_slot || o.preferred_slot || "No slot"}</div>
              <div className="text-[10px] uppercase tracking-wide text-gray-500 font-bold mt-1">Payment: {o.payment_method === "prepaid" ? "Prepaid ✓" : `COD · ₹${o.advance_paid} paid, ₹${o.amount_due} due`}</div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <select data-testid={`tech-status-${o.id}`} value={o.status} onChange={(e)=>upd(o.id, { status: e.target.value })} className="bg-[#FFF3D9] rounded-xl px-2 py-2 text-xs outline-none font-semibold">
                <option value="assigned">assigned</option><option value="in_progress">in_progress</option><option value="completed">completed</option><option value="cancelled">cancelled</option>
              </select>
              <input placeholder="Assigned slot" defaultValue={o.assigned_slot || ""} onBlur={(e)=>e.target.value !== (o.assigned_slot||"") && upd(o.id, { assigned_slot: e.target.value })} className="bg-[#FFF3D9] rounded-xl px-2 py-2 text-xs outline-none"/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
