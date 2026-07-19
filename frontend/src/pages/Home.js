import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Wallet, Search, Sparkles, Wrench, ShoppingBag, Zap, Phone, MessageCircle, ChevronRight, Clock } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { motion } from "framer-motion";

export default function Home() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [wallet, setWallet] = useState(0);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [unread, setUnread] = useState(0);
  const [showQuick, setShowQuick] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [w, p, o, n] = await Promise.all([
          api.get("/wallet"), api.get("/products"), api.get("/orders"), api.get("/notifications"),
        ]);
        setWallet(w.data.balance);
        setProducts(p.data.slice(0, 4));
        setOrders(o.data.slice(0, 2));
        setUnread(n.data.filter(x => !x.read).length);
      } catch {}
    })();
  }, []);

  const chips = ["iPhone 11 screen", "Samsung battery", "Redmi Note screen", "OnePlus repair"];

  return (
    <div className="pb-4">
      {/* Hero */}
      <div className="hero-grad text-white pt-8 pb-16 px-4 rounded-b-[32px] relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-sm bg-black/20 backdrop-blur-md rounded-full px-3 py-1">
            <span>📍</span> Jammu, J&K
          </div>
          <div className="flex items-center gap-2">
            <button data-testid="wallet-chip" onClick={() => nav("/wallet")} className="bg-black/20 backdrop-blur-md rounded-full px-3 py-1.5 text-sm flex items-center gap-1.5">
              <Wallet size={14} /> ₹{wallet}
            </button>
            <button data-testid="notification-bell" onClick={() => nav("/notifications")} className="relative w-9 h-9 rounded-full bg-black/20 backdrop-blur-md flex items-center justify-center">
              <Bell size={18} />
              {unread > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-yellow-300 border border-white" />}
            </button>
          </div>
        </div>
        <h1 className="mt-6 text-3xl font-black tracking-tight">Hi {(user?.name || "there").slice(0, 12)} 👋</h1>
        <p className="text-white/85 mt-1 text-sm">What would you like to fix today?</p>

        <div className="mt-5 bg-white rounded-full flex items-center p-1.5 shadow-lg">
          <Sparkles size={18} className="ml-3 text-[#FF4B1F]" />
          <input
            data-testid="home-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && nav(`/repair?q=${encodeURIComponent(search)}`)}
            placeholder="Search your mobile model..."
            className="flex-1 bg-transparent outline-none px-3 text-[#1a1a1a] text-sm"
          />
          <button data-testid="home-search-btn" onClick={() => nav(`/repair?q=${encodeURIComponent(search)}`)} className="w-10 h-10 rounded-full bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white flex items-center justify-center">
            <Search size={16} />
          </button>
        </div>

        <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
          {chips.map(c => (
            <button key={c} onClick={() => nav(`/repair?q=${encodeURIComponent(c)}`)} className="flex-shrink-0 bg-white/15 backdrop-blur-sm rounded-full px-3 py-1.5 text-xs flex items-center gap-1">
              <Sparkles size={12} /> {c}
            </button>
          ))}
        </div>
      </div>

      {/* Action tiles */}
      <div className="px-4 -mt-8 grid grid-cols-2 gap-3 relative z-10">
        <motion.button whileTap={{ scale: 0.96 }} data-testid="repair-tile" onClick={() => nav("/repair")} className="hero-grad text-white rounded-3xl p-5 text-left shadow-xl shadow-orange-500/30">
          <div className="w-11 h-11 rounded-2xl bg-white/25 backdrop-blur flex items-center justify-center mb-16">
            <Wrench size={20} />
          </div>
          <div className="text-xl font-black leading-tight">Repair<br/>My Phone</div>
          <div className="text-xs text-white/80 mt-1">Doorstep in 30 mins</div>
        </motion.button>
        <motion.button whileTap={{ scale: 0.96 }} data-testid="shop-tile" onClick={() => nav("/shop")} className="blue-grad text-white rounded-3xl p-5 text-left shadow-xl shadow-blue-500/30">
          <div className="w-11 h-11 rounded-2xl bg-white/25 backdrop-blur flex items-center justify-center mb-16">
            <ShoppingBag size={20} />
          </div>
          <div className="text-xl font-black leading-tight">Shop<br/>Accessories</div>
          <div className="text-xs text-white/80 mt-1">Same day delivery</div>
        </motion.button>
      </div>

      {/* Small stats */}
      <div className="px-4 mt-3 grid grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl p-3 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-yellow-100 flex items-center justify-center mb-1"><Zap className="text-yellow-500" size={18}/></div>
          <div className="text-sm font-bold">30 mins</div>
          <div className="text-[11px] text-gray-500">Fast service</div>
        </div>
        <button onClick={() => setShowQuick(true)} className="bg-white rounded-2xl p-3 shadow-sm text-left">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center mb-1"><MessageCircle className="text-emerald-500" size={18}/></div>
          <div className="text-sm font-bold">Live Chat</div>
          <div className="text-[11px] text-gray-500">Get instant help</div>
        </button>
        <a href="tel:+919000000000" className="bg-white rounded-2xl p-3 shadow-sm block">
          <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center mb-1"><Phone className="text-blue-500" size={18}/></div>
          <div className="text-sm font-bold">Call</div>
          <div className="text-[11px] text-gray-500">Support</div>
        </a>
      </div>

      {/* Offers */}
      <div className="px-4 mt-4 flex gap-3 overflow-x-auto no-scrollbar">
        <div className="min-w-[280px] hero-grad rounded-3xl p-5 text-white relative overflow-hidden">
          <div className="text-xs bg-white/25 backdrop-blur rounded-full px-2.5 py-1 inline-block">OFFER</div>
          <div className="text-2xl font-black mt-2">50% OFF Screen Repair</div>
          <div className="text-xs opacity-90">This weekend only</div>
          <button onClick={() => nav("/repair")} className="mt-3 bg-white text-[#FF4B1F] px-4 py-2 rounded-full text-sm font-bold">Book Now →</button>
        </div>
        <div className="min-w-[220px] blue-grad rounded-3xl p-5 text-white">
          <div className="text-xs bg-white/25 rounded-full px-2.5 py-1 inline-block">FREE</div>
          <div className="text-xl font-black mt-2">Free Delivery</div>
          <div className="text-xs opacity-90">Accessories over ₹499</div>
        </div>
      </div>

      {/* Orders tracker */}
      {orders.length > 0 && (
        <div className="px-4 mt-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-black">Track your orders</h2>
            <button onClick={() => nav("/orders")} className="text-[#FF4B1F] text-sm font-semibold">View all</button>
          </div>
          <div className="space-y-2">
            {orders.map(o => (
              <button key={o.id} onClick={() => nav(`/orders/${o.id}`)} data-testid={`order-card-${o.id}`} className="w-full bg-white rounded-2xl p-3 flex items-center gap-3 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white flex items-center justify-center"><Clock size={18}/></div>
                <div className="flex-1 text-left">
                  <div className="font-bold text-sm">#{o.id.slice(0, 8)}</div>
                  <div className="text-xs text-gray-500">{o.items.length} item(s) · ₹{o.total}</div>
                </div>
                <span className="bg-yellow-100 text-yellow-800 text-xs rounded-full px-2.5 py-1 font-semibold capitalize">{o.status}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Popular products */}
      <div className="px-4 mt-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-black">Popular accessories</h2>
          <button onClick={() => nav("/shop")} className="text-[#FF4B1F] text-sm font-semibold flex items-center gap-1">See all <ChevronRight size={14}/></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {products.map(p => (
            <button key={p.id} onClick={() => nav(`/shop/${p.id}`)} data-testid={`home-product-${p.id}`} className="bg-white rounded-2xl p-2 text-left shadow-sm active:scale-95 transition">
              <div className="aspect-square bg-gray-50 rounded-xl overflow-hidden mb-2">
                {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />}
              </div>
              <div className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">{p.category}</div>
              <div className="text-sm font-bold truncate">{p.name}</div>
              <div className="text-[#FF4B1F] font-black text-sm mt-0.5">₹{p.price}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Quick menu */}
      {showQuick && (
        <div onClick={() => setShowQuick(false)} className="fixed inset-0 bg-black/40 z-40 flex items-end justify-center">
          <div onClick={(e)=>e.stopPropagation()} className="w-full max-w-md bg-white rounded-t-3xl p-4 pb-8">
            <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto mb-4" />
            <button onClick={() => { setShowQuick(false); document.querySelector('[data-testid=chat-fab]')?.click(); }} className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-gray-50">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 flex items-center justify-center"><MessageCircle className="text-emerald-500"/></div>
              <div className="text-left"><div className="font-bold">Live Chat</div><div className="text-xs text-gray-500">Get instant help</div></div>
            </button>
            <a href="tel:+919000000000" className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-gray-50">
              <div className="w-11 h-11 rounded-2xl bg-blue-100 flex items-center justify-center"><Phone className="text-blue-500"/></div>
              <div className="text-left"><div className="font-bold">Call / Contact</div><div className="text-xs text-gray-500">Phone, email, address</div></div>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
