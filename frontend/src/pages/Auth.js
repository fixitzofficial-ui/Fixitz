import React, { useState } from "react";
import { useAuth } from "../lib/auth";
import { useNavigate, Link } from "react-router-dom";
import { Wrench, Zap, Mail, Lock, User as UserIcon, Phone } from "lucide-react";
import { toast } from "sonner";

export default function Auth() {
  const { login, register, google } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", name: "", phone: "", referral_code: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (mode === "signup") {
      if (!form.name.trim()) return toast.error("Name is required");
      if (!/^\d{10}$/.test(form.phone.replace(/\D/g, "").slice(-10))) return toast.error("Enter a valid 10-digit mobile number");
    }
    setBusy(true);
    try {
      const user = mode === "login" ? await login(form.email, form.password) : await register(form);
      toast.success(mode === "login" ? "Welcome back!" : "Account created");
      if (user.role === "admin") nav("/admin");
      else if (user.role === "technician") nav("/tech");
      else nav("/");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Something went wrong");
    } finally { setBusy(false); }
  };

  const googleLogin = async () => {
    setBusy(true);
    try {
      const email = window.prompt("Enter your Google email for demo login:") || "";
      if (!email) return;
      const user = await google({ email, name: email.split("@")[0], google_sub: "demo-" + email });
      toast.success("Signed in with Google");
      if (user.role === "admin") nav("/admin");
      else if (user.role === "technician") nav("/tech");
      else nav("/");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Google login failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen splash-bg flex flex-col items-center justify-center p-6">
      <div className="text-center mb-6">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-white flex items-center justify-center neon-orange">
          <Wrench size={38} className="text-[#FF6A00]" strokeWidth={2.5} />
        </div>
        <h1 className="mt-4 text-white text-4xl font-black tracking-tight flex items-center justify-center gap-1">
          Fixit<span className="text-yellow-300">Z</span>
          <Zap className="text-yellow-300 ml-1" size={30} fill="currentColor" />
        </h1>
        <p className="text-white/85 text-sm mt-1">Doorstep mobile repair · Jammu</p>
      </div>

      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl">
        <div className="flex bg-[#FFF3D9] rounded-full p-1 mb-5">
          <button data-testid="auth-tab-login" onClick={() => setMode("login")} className={`flex-1 py-2 rounded-full text-sm font-bold transition ${mode==="login" ? "bg-white shadow text-[#FF6A00]" : "text-[#8a6a1f]"}`}>Login</button>
          <button data-testid="auth-tab-signup" onClick={() => setMode("signup")} className={`flex-1 py-2 rounded-full text-sm font-bold transition ${mode==="signup" ? "bg-white shadow text-[#FF6A00]" : "text-[#8a6a1f]"}`}>Sign up</button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <>
              <div className="relative">
                <UserIcon size={18} className="absolute top-3.5 left-3 text-gray-400" />
                <input data-testid="auth-name" required value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} placeholder="Your full name" className="w-full bg-[#FFF8EC] rounded-2xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#FF6A00]" />
              </div>
              <div className="relative">
                <Phone size={18} className="absolute top-3.5 left-3 text-gray-400" />
                <input data-testid="auth-phone" required type="tel" value={form.phone} onChange={(e)=>setForm({...form,phone:e.target.value})} placeholder="Mobile number (10 digits)" className="w-full bg-[#FFF8EC] rounded-2xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#FF6A00]" />
              </div>
            </>
          )}
          <div className="relative">
            <Mail size={18} className="absolute top-3.5 left-3 text-gray-400" />
            <input data-testid="auth-email" required type="email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} placeholder="Email" className="w-full bg-[#FFF8EC] rounded-2xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#FF6A00]" />
          </div>
          <div className="relative">
            <Lock size={18} className="absolute top-3.5 left-3 text-gray-400" />
            <input data-testid="auth-password" required type="password" value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})} placeholder="Password" className="w-full bg-[#FFF8EC] rounded-2xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#FF6A00]" />
          </div>
          {mode === "signup" && (
            <input data-testid="auth-referral" value={form.referral_code} onChange={(e)=>setForm({...form,referral_code:e.target.value})} placeholder="Referral code (optional)" className="w-full bg-[#FFF8EC] rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#FF6A00]" />
          )}
          <button data-testid="auth-submit" disabled={busy} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FF6A00] via-[#FF4B1F] to-[#FFC107] text-white font-black shadow-lg shadow-orange-500/40 hover:opacity-95 active:scale-[0.98] transition">
            {busy ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
          </button>
        </form>
        <div className="text-center my-4 text-xs text-gray-400">or</div>
        <button data-testid="auth-google" onClick={googleLogin} className="w-full py-3 rounded-2xl border border-gray-200 flex items-center justify-center gap-2 hover:bg-gray-50 font-medium text-sm">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="g" className="w-5 h-5" />
          Continue with Google
        </button>
        <div className="mt-4 text-center text-xs text-gray-500">
          <Link to="/legal/terms" className="underline">Terms</Link> · <Link to="/legal/privacy" className="underline">Privacy</Link>
        </div>
      </div>
    </div>
  );
}
