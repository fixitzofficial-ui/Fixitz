import React from "react";
import { motion } from "framer-motion";
import { Wrench, Zap } from "lucide-react";

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 z-50 splash-bg flex items-center justify-center overflow-hidden">
      {/* speed lines */}
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="speed-line" style={{
          top: `${20 + i * 12}%`,
          width: "60%",
          animationDelay: `${i * 0.15}s`,
        }} />
      ))}
      <motion.div
        initial={{ scale: 0.4, opacity: 0, y: 40 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
        className="text-center"
      >
        <div className="w-24 h-24 mx-auto rounded-3xl bg-white flex items-center justify-center neon-orange">
          <Wrench size={44} className="text-[#FF4B1F]" strokeWidth={2.5} />
        </div>
        <motion.h1
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6 text-white text-5xl font-black tracking-tight flex items-center justify-center gap-2"
        >
          Fixit<span className="text-yellow-300">Z</span>
          <motion.span
            animate={{ x: [0, 4, 0] }}
            transition={{ duration: 0.8, repeat: Infinity }}
          >
            <Zap className="text-yellow-300" size={40} fill="currentColor" />
          </motion.span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-white/80 mt-2 text-sm tracking-wide"
        >Doorstep repairs in 30 minutes · Jammu, J&amp;K</motion.p>
      </motion.div>
    </div>
  );
}
