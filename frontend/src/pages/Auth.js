import React, { useState } from "react";
import { useAuth } from "../lib/auth";
import { useNavigate, Link } from "react-router-dom";
import { Wrench, Zap, Mail, Lock, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

export default function Auth() {
  const { login, register, google } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", name: "", referral_code: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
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
    // Demo Google login — in a real deployment this hooks into the
    // Emergent-managed Google OAuth flow. Here we generate a session
    // for a demo Google user so the UX is functional end-to-end.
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
      <div className="text-center mb-8">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-white flex items-center justify-center neon-orange">
          <Wrench size={38} className="text-[#FF4B1F]" strokeWidth={2.5} />
        </div>
        <h1 className="mt-4 text-white text-4xl font-black tracking-tight flex items-center justify-center gap-1">
          Fixit<span className="text-yellow-300">Z</span>
          <Zap className="text-yellow-300 ml-1" size={30} fill="currentColor" />
        </h1>
        <p className="text-white/80 text-sm mt-1">Mobile repair at your doorstep</p>
      </div>

      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl">
        <div className="flex bg-[#F5F6FA] rounded-full p-1 mb-6">
          <button data-testid="auth-tab-login" onClick={() => setMode("login")} className={`flex-1 py-2 rounded-full text-sm font-semibold transition ${mode==="login" ? "bg-white shadow text-[#FF4B1F]" : "text-[#6b7280]"}`}>Login</button>
          <button data-testid="auth-tab-signup" onClick={() => setMode("signup")} className={`flex-1 py-2 rounded-full text-sm font-semibold transition ${mode==="signup" ? "bg-white shadow text-[#FF4B1F]" : "text-[#6b7280]"}`}>Sign up</button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <div className="relative">
              <UserIcon size={18} className="absolute top-3.5 left-3 text-gray-400" />
              <input data-testid="auth-name" required value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} placeholder="Your name" className="w-full bg-[#F5F6FA] rounded-2xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#FF4B1F]" />
            </div>
          )}
          <div className="relative">
            <Mail size={18} className="absolute top-3.5 left-3 text-gray-400" />
            <input data-testid="auth-email" required type="email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} placeholder="Email" className="w-full bg-[#F5F6FA] rounded-2xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#FF4B1F]" />
          </div>
          <div className="relative">
            <Lock size={18} className="absolute top-3.5 left-3 text-gray-400" />
            <input data-testid="auth-password" required type="password" value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})} placeholder="Password" className="w-full bg-[#F5F6FA] rounded-2xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-[#FF4B1F]" />
          </div>
          {mode === "signup" && (
            <input data-testid="auth-referral" value={form.referral_code} onChange={(e)=>setForm({...form,referral_code:e.target.value})} placeholder="Referral code (optional)" className="w-full bg-[#F5F6FA] rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[#FF4B1F]" />
          )}
          <button data-testid="auth-submit" disabled={busy} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white font-bold shadow-lg shadow-orange-500/30 hover:opacity-95 active:scale-[0.98] transition">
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
