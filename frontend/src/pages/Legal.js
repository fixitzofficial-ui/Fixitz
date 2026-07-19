import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const CONTENT = {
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
  help: {
    title: "Help Center",
    body: [
      "For any query, tap the Live Chat button at the bottom right — an agent will reply in real-time.",
      "Call us at +91-9000000000 (Mon-Sat, 10 AM - 8 PM IST).",
      "Email: support@fixitz.in",
      "Address: FixitZ Services, Gandhi Nagar, Jammu, J&K - 180004.",
    ],
  },
  contact: {
    title: "Contact Us",
    body: [
      "FixitZ Services",
      "Gandhi Nagar, Jammu, J&K - 180004",
      "Phone: +91-9000000000",
      "Email: support@fixitz.in",
      "Hours: Monday - Saturday, 10 AM - 8 PM IST",
    ],
  },
};

export default function Legal() {
  const { section = "terms" } = useParams();
  const nav = useNavigate();
  const c = CONTENT[section] || CONTENT.terms;
  const other = Object.keys(CONTENT).filter(k => k !== section);
  return (
    <div>
      <div className="hero-grad text-white pt-6 pb-8 px-4 rounded-b-[28px] flex items-center gap-3">
        <button onClick={()=>nav(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><ArrowLeft size={18}/></button>
        <h1 className="text-2xl font-black">{c.title}</h1>
      </div>
      <div className="px-4 mt-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm space-y-3 text-sm text-gray-700">
          {c.body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-2">
          {other.map(k => (
            <button key={k} onClick={()=>nav(`/legal/${k}`)} className="text-xs bg-white rounded-full px-4 py-2 font-semibold border border-gray-200 whitespace-nowrap capitalize">{CONTENT[k].title}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
