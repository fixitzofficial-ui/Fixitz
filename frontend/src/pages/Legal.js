import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Phone, Mail, MessageCircle, MapPin, ChevronDown } from "lucide-react";
import { api } from "../lib/api";

const STATIC = {
  refund: {
    title: "Refund Policy",
    body: [
      "The ₹100 advance paid for COD orders is fully refundable if the service is cancelled or not delivered by FixitZ.",
      "Once the repair or service has been completed and accepted, the amount paid is non-refundable.",
      "Prepaid orders for accessories can be refunded within 7 days of delivery if the product is unused and returned in original packaging.",
      "Refunds are processed to the original payment method within 5-7 business days.",
    ],
  },
  terms: {
    title: "Terms & Conditions",
    body: [
      "By using FixitZ you agree to these Terms. FixitZ operates in Jammu, J&K and provides doorstep repair and accessory services.",
      "You must be at least 18 years old to book services. Provide accurate device details for correct diagnosis and pricing.",
      "FixitZ reserves the right to reassign technicians, revise time slots, or decline services that are physically or legally unsafe.",
      "All accessories are covered by the manufacturer warranty stated on the product page.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    body: [
      "We collect only the information required to service your orders: name, email, phone, and delivery address.",
      "Payment data is processed by Razorpay and never stored on our servers.",
      "We do not sell your personal data. Anonymous, aggregated usage data may be used to improve the product.",
      "You can request account deletion any time via the Help Center.",
    ],
  },
};

export default function Legal() {
  const { section = "terms" } = useParams();
  const nav = useNavigate();
  const [faqs, setFaqs] = useState([]);
  const [cfg, setCfg] = useState({ phone: "+91-9000000000", email: "support@fixitz.in", whatsapp: "+919000000000", address: "Gandhi Nagar, Jammu, J&K" });
  const [open, setOpen] = useState(null);

  useEffect(() => {
    api.get("/faqs").then(r => setFaqs(r.data)).catch(()=>{});
    api.get("/site-config").then(r => setCfg(r.data)).catch(()=>{});
  }, []);

  const other = ["terms", "privacy", "refund", "faq", "help", "contact"].filter(k => k !== section);

  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px] flex items-center gap-3">
        <button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/25 flex items-center justify-center"><ArrowLeft size={18}/></button>
        <h1 className="text-2xl font-black capitalize">{section === "faq" ? "FAQ" : STATIC[section]?.title || section}</h1>
      </div>
      <div className="px-4 mt-4">
        {STATIC[section] && (
          <div className="bg-white rounded-2xl p-5 shadow-sm space-y-3 text-sm text-gray-700">
            {STATIC[section].body.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        )}

        {section === "faq" && (
          <div className="space-y-2">
            {faqs.map((f, i) => (
              <div key={f.id} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <button data-testid={`faq-item-${i}`} onClick={()=>setOpen(open===f.id ? null : f.id)} className="w-full p-4 flex items-center justify-between text-left">
                  <div className="font-bold text-sm pr-2">{f.question}</div>
                  <ChevronDown className={`text-[#FF6A00] transition-transform ${open===f.id ? "rotate-180" : ""}`} size={18}/>
                </button>
                {open === f.id && <div className="px-4 pb-4 text-xs text-gray-600 leading-relaxed">{f.answer}</div>}
              </div>
            ))}
          </div>
        )}

        {(section === "help" || section === "contact") && (
          <div className="space-y-3">
            <a href={`tel:${cfg.phone}`} className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3 lift">
              <div className="w-11 h-11 rounded-xl bg-[#FF6A00] text-white flex items-center justify-center"><Phone/></div>
              <div><div className="text-xs text-gray-500">Call us</div><div className="font-black">{cfg.phone}</div></div>
            </a>
            <a href={`mailto:${cfg.email}`} className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3 lift">
              <div className="w-11 h-11 rounded-xl bg-[#4A7BFF] text-white flex items-center justify-center"><Mail/></div>
              <div><div className="text-xs text-gray-500">Email</div><div className="font-black">{cfg.email}</div></div>
            </a>
            <a href={`https://wa.me/${cfg.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3 lift">
              <div className="w-11 h-11 rounded-xl bg-emerald-500 text-white flex items-center justify-center"><MessageCircle/></div>
              <div><div className="text-xs text-gray-500">WhatsApp</div><div className="font-black">{cfg.whatsapp}</div></div>
            </a>
            <div className="bg-white rounded-2xl p-4 shadow-sm flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#111] text-white flex items-center justify-center flex-shrink-0"><MapPin/></div>
              <div><div className="text-xs text-gray-500">Address</div><div className="font-black text-sm">{cfg.address}</div></div>
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-2">
          {other.map(k => (
            <button key={k} onClick={()=>nav(`/legal/${k}`)} className="text-xs bg-white rounded-full px-4 py-2 font-bold border border-gray-200 whitespace-nowrap capitalize">{k === "faq" ? "FAQ" : STATIC[k]?.title || k}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
