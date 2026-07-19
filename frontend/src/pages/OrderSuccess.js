import React, { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Zap } from "lucide-react";

export default function OrderSuccess() {
  const nav = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    const t = setTimeout(() => {}, 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="min-h-screen splash-bg flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {[0,1,2,3,4,5].map(i => (
        <div key={i} className="speed-line" style={{ top: `${15 + i*11}%`, width: "70%", animationDelay: `${i*0.12}s`}}/>
      ))}
      <motion.div
        initial={{ scale: 0.3, rotate: -10, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="w-28 h-28 rounded-full bg-white flex items-center justify-center neon-orange"
      >
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 }}>
          <Check size={56} className="text-[#FF4B1F]" strokeWidth={3.5}/>
        </motion.div>
      </motion.div>
      <motion.h1
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="mt-8 text-white text-4xl font-black tracking-tight flex items-center gap-2"
      >
        Order Confirmed <Zap className="text-yellow-300" size={30} fill="currentColor"/>
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="text-white/85 mt-2 text-center">
        Your FixitZ order <span className="font-bold">#{id?.slice(0,8)}</span> is placed.<br/>
        Our technician will confirm your time slot shortly.
      </motion.p>
      <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay: 0.9}} className="mt-8 flex flex-col gap-2 w-full max-w-xs">
        <button data-testid="view-order" onClick={() => nav(`/orders/${id}`)} className="bg-white text-[#FF4B1F] font-black rounded-full py-3.5">Track order</button>
        <button data-testid="back-home" onClick={() => nav("/")} className="bg-white/20 backdrop-blur text-white rounded-full py-3.5 font-semibold">Back to home</button>
      </motion.div>
    </div>
  );
}
