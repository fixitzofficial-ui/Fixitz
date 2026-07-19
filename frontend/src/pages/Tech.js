import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { LogOut, Phone, Clock } from "lucide-react";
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
    <div className="min-h-screen bg-[#F5F6FA]">
      <div className="dark-hero text-white px-4 py-6">
        <div className="flex justify-between items-center">
          <div><div className="text-xs opacity-70">Technician Panel</div><h1 className="text-2xl font-black">Hi, {user.name}</h1></div>
          <button onClick={()=>{logout(); nav("/auth");}} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><LogOut size={16}/></button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs opacity-70">Total</div><div className="text-xl font-black">{orders.length}</div></div>
          <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs opacity-70">Active</div><div className="text-xl font-black">{orders.filter(o=>["assigned","in_progress"].includes(o.status)).length}</div></div>
          <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs opacity-70">Done</div><div className="text-xl font-black">{orders.filter(o=>o.status==="completed").length}</div></div>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {orders.length === 0 && <div className="text-center py-16 text-gray-500">No assigned orders</div>}
        {orders.map(o => (
          <div key={o.id} className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex justify-between"><div><div className="font-black">#{o.id.slice(0,8)}</div><div className="text-xs text-gray-500 capitalize">{o.type} · {o.user_email}</div></div><span className="bg-yellow-100 text-yellow-800 text-xs rounded-full px-2 py-1 font-semibold capitalize">{o.status}</span></div>
            {o.items?.[0]?.model_name && <div className="mt-2 text-sm"><b>{o.items[0].model_name}</b> — {o.items[0].issue_name}</div>}
            <div className="text-xs text-gray-500 mt-1 flex items-center gap-1"><Clock size={12}/> {o.assigned_slot || o.preferred_slot || "No slot"}</div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <select data-testid={`tech-status-${o.id}`} value={o.status} onChange={(e)=>upd(o.id, { status: e.target.value })} className="bg-[#F5F6FA] rounded-xl px-2 py-2 text-xs outline-none">
                <option value="assigned">assigned</option><option value="in_progress">in_progress</option><option value="completed">completed</option><option value="cancelled">cancelled</option>
              </select>
              <input placeholder="Assigned slot" defaultValue={o.assigned_slot || ""} onBlur={(e)=>e.target.value !== (o.assigned_slot||"") && upd(o.id, { assigned_slot: e.target.value })} className="bg-[#F5F6FA] rounded-xl px-2 py-2 text-xs outline-none"/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
