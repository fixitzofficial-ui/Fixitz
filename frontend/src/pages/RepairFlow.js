import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { ArrowLeft, Search, ChevronRight, Monitor, Battery, Plug, Droplet, Volume2, Camera, Cpu, Shield, Clock } from "lucide-react";
import { toast } from "sonner";

const ICONS = { monitor: Monitor, battery: Battery, plug: Plug, droplet: Droplet, "volume-2": Volume2, camera: Camera, cpu: Cpu, shield: Shield };

export default function RepairFlow() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [step, setStep] = useState(params.get("q") ? "model" : "brand");
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [issues, setIssues] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [selectedModel, setSelectedModel] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [q, setQ] = useState(params.get("q") || "");
  const [slot, setSlot] = useState("");
  const [payment, setPayment] = useState("prepaid");
  const [addresses, setAddresses] = useState([]);
  const [address, setAddress] = useState(null);
  const [newAddr, setNewAddr] = useState({ line1: "", pincode: "", phone: "" });
  const [coupon, setCoupon] = useState("");
  const [couponInfo, setCouponInfo] = useState(null);
  const [useWallet, setUseWallet] = useState(false);
  const [wallet, setWallet] = useState(0);

  useEffect(() => {
    (async () => {
      const [b, i, a, w] = await Promise.all([api.get("/brands"), api.get("/issues"), api.get("/addresses"), api.get("/wallet")]);
      setBrands(b.data); setIssues(i.data); setAddresses(a.data); setWallet(w.data.balance);
      if (a.data.length) setAddress(a.data[0].id);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await api.get("/models", { params: { brand_id: selectedBrand?.id, q } });
      setModels(data);
    })();
  }, [selectedBrand, q]);

  const filteredModels = useMemo(() => {
    if (!q) return models;
    return models.filter(m => m.name.toLowerCase().includes(q.toLowerCase()));
  }, [models, q]);

  const slots = ["Today 2:00-3:00 PM", "Today 4:00-5:00 PM", "Today 6:00-7:00 PM", "Tomorrow 10:00-11:00 AM", "Tomorrow 12:00-1:00 PM", "Tomorrow 3:00-4:00 PM"];

  const applyCoupon = async () => {
    if (!coupon.trim() || !selectedIssue) return;
    try {
      const { data } = await api.post("/coupons/apply", null, { params: { code: coupon, amount: selectedIssue.base_price } });
      setCouponInfo(data);
      toast.success(`Applied! Saved ₹${data.discount}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Invalid coupon");
    }
  };

  const addAddress = async () => {
    if (!newAddr.line1 || !newAddr.pincode || !newAddr.phone) return toast.error("Fill address");
    const { data } = await api.post("/addresses", { label: "Home", ...newAddr, city: "Jammu", state: "J&K" });
    setAddresses([...addresses, data]);
    setAddress(data.id);
    setNewAddr({ line1: "", pincode: "", phone: "" });
    toast.success("Address added");
  };

  const placeOrder = async () => {
    if (!address) return toast.error("Select or add an address");
    if (!slot) return toast.error("Pick a time slot");
    try {
      // create order
      const { data: order } = await api.post("/orders", {
        type: "repair",
        items: [{ brand_id: selectedBrand.id, brand_name: selectedBrand.name, model_id: selectedModel.id, model_name: selectedModel.name, issue_id: selectedIssue.id, issue_name: selectedIssue.name, price: selectedIssue.base_price, quantity: 1 }],
        address_id: address,
        preferred_slot: slot,
        payment_method: payment,
        coupon_code: couponInfo?.coupon?.code,
        use_wallet: useWallet,
      });
      // mock payment
      if (order.amount_paid_now > 0) {
        const { data: po } = await api.post("/payments/order", null, { params: { amount: order.amount_paid_now } });
        await api.post("/payments/verify", null, { params: { order_id: po.order_id } });
      }
      nav(`/success/${order.id}`);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to place order");
    }
  };

  const goBack = () => {
    if (step === "book") setStep("issue");
    else if (step === "issue") setStep("model");
    else if (step === "model") setStep("brand");
    else nav("/");
  };

  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px]">
        <div className="flex items-center gap-3">
          <button data-testid="repair-back" onClick={goBack} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button>
          <div>
            <h1 className="text-2xl font-black">
              {step === "brand" && "Select Brand"}
              {step === "model" && (selectedBrand?.name || "Select Model")}
              {step === "issue" && (selectedModel?.name || "Select Issue")}
              {step === "book" && "Book Repair"}
            </h1>
            <p className="text-xs opacity-85">
              {step === "brand" && "Pick your phone brand for a doorstep repair"}
              {step === "model" && "Search or pick your device model"}
              {step === "issue" && "What's the issue with your device?"}
              {step === "book" && "Choose slot, address & payment"}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4">
        {step === "brand" && (
          <>
            <div className="bg-white rounded-2xl p-2 flex items-center gap-2 shadow-sm mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] flex items-center justify-center text-white"><Search size={16}/></div>
              <div className="flex-1">
                <div className="font-bold text-sm">Search directly by model</div>
                <input data-testid="model-search" value={q} onChange={(e)=>setQ(e.target.value)} placeholder="e.g. iPhone 13, Redmi Note 12..." className="w-full text-xs text-gray-500 outline-none" />
              </div>
              <button onClick={()=>{ if(q) setStep("model"); }} className="p-2"><ChevronRight/></button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {brands.map(b => (
                <button data-testid={`brand-${b.name}`} key={b.id} onClick={() => { setSelectedBrand(b); setStep("model"); }} className="bg-white rounded-2xl p-4 flex flex-col items-center gap-2 shadow-sm active:scale-95 transition">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-50 to-pink-50 flex items-center justify-center font-black text-[#FF4B1F] text-lg">{b.name[0]}</div>
                  <div className="text-sm font-bold text-center">{b.name}</div>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "model" && (
          <>
            <div className="bg-white rounded-2xl p-2 flex items-center gap-2 shadow-sm mb-4">
              <Search size={16} className="ml-2 text-gray-400"/>
              <input data-testid="model-list-search" value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Search model..." className="flex-1 py-2 text-sm outline-none" />
            </div>
            <div className="space-y-2">
              {filteredModels.map(m => (
                <button data-testid={`model-${m.name}`} key={m.id} onClick={() => { setSelectedModel(m); setStep("issue"); }} className="w-full bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm active:scale-98">
                  <div className="text-left">
                    <div className="font-bold text-sm">{m.name}</div>
                    <div className="text-xs text-gray-500">From ₹499</div>
                  </div>
                  <ChevronRight className="text-gray-400" />
                </button>
              ))}
              {filteredModels.length === 0 && <div className="text-center text-sm text-gray-500 py-8">No models found. Try search.</div>}
            </div>
          </>
        )}

        {step === "issue" && (
          <div className="grid grid-cols-2 gap-3">
            {issues.map(i => {
              const Icon = ICONS[i.icon] || Monitor;
              return (
                <button data-testid={`issue-${i.name}`} key={i.id} onClick={() => { setSelectedIssue(i); setStep("book"); }} className="bg-white rounded-2xl p-4 text-left shadow-sm active:scale-95 transition">
                  <div className="w-11 h-11 rounded-2xl bg-orange-100 flex items-center justify-center mb-3"><Icon className="text-[#FF4B1F]" size={20}/></div>
                  <div className="font-bold text-sm leading-tight">{i.name}</div>
                  <div className="text-xs text-gray-500 mt-1">{i.description}</div>
                  <div className="text-[#FF4B1F] font-black text-sm mt-2">From ₹{i.base_price}</div>
                </button>
              );
            })}
          </div>
        )}

        {step === "book" && selectedIssue && (
          <div className="space-y-4 pb-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">Repair Summary</div>
              <div className="flex justify-between">
                <div><div className="font-bold text-sm">{selectedModel?.name}</div><div className="text-xs text-gray-500">{selectedIssue.name}</div></div>
                <div className="text-[#FF4B1F] font-black">₹{selectedIssue.base_price}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-3 flex items-center gap-1"><Clock size={12}/> Preferred Time Slot</div>
              <div className="grid grid-cols-2 gap-2">
                {slots.map(s => (
                  <button data-testid={`slot-${s}`} key={s} onClick={()=>setSlot(s)} className={`text-xs rounded-2xl px-3 py-2.5 border ${slot===s ? "bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white border-transparent" : "bg-white border-gray-200"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-3">Address</div>
              {addresses.map(a => (
                <label key={a.id} className={`flex items-start gap-2 p-3 rounded-2xl border mb-2 ${address===a.id ? "border-[#FF4B1F] bg-orange-50" : "border-gray-200"}`}>
                  <input type="radio" checked={address===a.id} onChange={()=>setAddress(a.id)} data-testid={`address-${a.id}`} />
                  <div className="text-sm"><div className="font-bold">{a.label}</div><div className="text-xs text-gray-600">{a.line1}, {a.city} - {a.pincode}</div><div className="text-xs text-gray-500">{a.phone}</div></div>
                </label>
              ))}
              <div className="mt-2 grid grid-cols-1 gap-2">
                <input data-testid="new-addr-line1" placeholder="Address line" value={newAddr.line1} onChange={(e)=>setNewAddr({...newAddr, line1: e.target.value})} className="bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
                <div className="flex gap-2">
                  <input data-testid="new-addr-pin" placeholder="Pincode" value={newAddr.pincode} onChange={(e)=>setNewAddr({...newAddr, pincode: e.target.value})} className="flex-1 bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
                  <input data-testid="new-addr-phone" placeholder="Phone" value={newAddr.phone} onChange={(e)=>setNewAddr({...newAddr, phone: e.target.value})} className="flex-1 bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
                </div>
                <button data-testid="add-address" onClick={addAddress} className="text-sm bg-black text-white rounded-xl py-2 font-semibold">Add address</button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-3">Coupon</div>
              <div className="flex gap-2">
                <input data-testid="coupon-input" value={coupon} onChange={(e)=>setCoupon(e.target.value)} placeholder="Try WELCOME50" className="flex-1 bg-[#F5F6FA] rounded-xl px-3 py-2 text-sm outline-none"/>
                <button data-testid="coupon-apply" onClick={applyCoupon} className="bg-black text-white rounded-xl px-4 text-sm font-semibold">Apply</button>
              </div>
              {couponInfo && <div className="text-emerald-600 text-xs mt-2 font-semibold">Saved ₹{couponInfo.discount}</div>}
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-3">Payment</div>
              <button data-testid="pay-prepaid" onClick={()=>setPayment("prepaid")} className={`w-full flex items-center justify-between p-3 rounded-2xl border mb-2 ${payment==="prepaid" ? "border-[#FF4B1F] bg-orange-50" : "border-gray-200"}`}>
                <div className="text-left"><div className="font-bold text-sm">Pay full online</div><div className="text-xs text-gray-500">Razorpay · UPI / Cards</div></div>
                <input type="radio" checked={payment==="prepaid"} readOnly/>
              </button>
              <button data-testid="pay-cod" onClick={()=>setPayment("cod_advance")} className={`w-full flex items-center justify-between p-3 rounded-2xl border ${payment==="cod_advance" ? "border-[#FF4B1F] bg-orange-50" : "border-gray-200"}`}>
                <div className="text-left"><div className="font-bold text-sm">COD with ₹100 advance</div><div className="text-xs text-gray-500">Balance in cash on completion</div></div>
                <input type="radio" checked={payment==="cod_advance"} readOnly/>
              </button>
            </div>

            {wallet > 0 && (
              <label className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
                <div><div className="font-bold text-sm">Use wallet</div><div className="text-xs text-gray-500">Balance ₹{wallet}</div></div>
                <input type="checkbox" data-testid="use-wallet" checked={useWallet} onChange={(e)=>setUseWallet(e.target.checked)}/>
              </label>
            )}

            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>₹{selectedIssue.base_price}</span></div>
              {couponInfo && <div className="flex justify-between text-sm text-emerald-600"><span>Discount</span><span>-₹{couponInfo.discount}</span></div>}
              <div className="flex justify-between font-black text-lg mt-2 pt-2 border-t"><span>Total</span><span className="text-[#FF4B1F]">₹{selectedIssue.base_price - (couponInfo?.discount || 0)}</span></div>
              {payment==="cod_advance" && <div className="text-xs text-orange-600 mt-1">Pay ₹100 now · balance on completion</div>}
            </div>

            <button data-testid="place-order" onClick={placeOrder} className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white font-black shadow-lg shadow-orange-500/40">Confirm & {payment === "prepaid" ? "Pay" : "Pay ₹100 advance"}</button>
          </div>
        )}
      </div>
    </div>
  );
}
