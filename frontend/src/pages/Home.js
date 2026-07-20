import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Wallet, Search, Sparkles, Wrench, ShoppingBag, Zap, Phone, MessageCircle, ChevronRight, Clock, Star, Shield, Award, Truck, ChevronLeft } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { motion, AnimatePresence } from "framer-motion";

export default function Home() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [wallet, setWallet] = useState(0);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [unread, setUnread] = useState(0);
  const [banners, setBanners] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [openFaq, setOpenFaq] = useState(null);
  const [slide, setSlide] = useState(0);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [w, p, o, n, b, r, f] = await Promise.all([
          api.get("/wallet"), api.get("/products"), api.get("/orders"), api.get("/notifications"),
          api.get("/banners"), api.get("/reviews"), api.get("/faqs"),
        ]);
        setWallet(w.data.balance);
        setProducts(p.data.slice(0, 6));
        setOrders(o.data.slice(0, 2));
        setUnread(n.data.filter(x => !x.read).length);
        setBanners(b.data);
        setReviews(r.data);
        setFaqs(f.data);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setSlide(s => (s + 1) % banners.length), 4500);
    return () => clearInterval(t);
  }, [banners.length]);

  const chips = ["iPhone 11 screen", "Samsung battery", "Redmi Note screen", "OnePlus repair"];

  const bannerClick = (b) => {
    if (b?.cta_link) nav(b.cta_link);
    else nav("/repair");
  };

  return (
    <div className="pb-4">
      {/* Sticky top */}
      <div className="sticky-top px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.15em] font-bold text-[#FF6A00]">📍 Jammu, J&amp;K</div>
            <div className="font-black text-[15px] text-[#111]">Hi, {(user?.name || "there").split(" ")[0]} <span className="float inline-block">👋</span></div>
          </div>
          <div className="flex items-center gap-2">
            <button data-testid="wallet-chip" onClick={() => nav("/wallet")} className="bg-gradient-to-r from-[#FFC107] to-[#FF8A00] text-[#111] rounded-full px-3 py-1.5 text-xs font-black flex items-center gap-1 shadow-md">
              <Wallet size={14} /> ₹{wallet}
            </button>
            <button data-testid="notification-bell" onClick={() => nav("/notifications")} className="relative w-9 h-9 rounded-full bg-[#111] text-white flex items-center justify-center">
              <Bell size={16} />
              {unread > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-yellow-300 border-2 border-[#111]" />}
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-4 mt-3">
        <div className="bg-white rounded-full flex items-center p-1.5 shadow-md border border-[#FFE7B8]">
          <Sparkles size={18} className="ml-3 text-[#FF6A00]" />
          <input
            data-testid="home-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && nav(`/repair?q=${encodeURIComponent(search)}`)}
            placeholder="Search your mobile model..."
            className="flex-1 bg-transparent outline-none px-3 text-[#111] text-sm placeholder:text-[#a08a5c]"
          />
          <button data-testid="home-search-btn" onClick={() => nav(`/repair?q=${encodeURIComponent(search)}`)} className="w-10 h-10 rounded-full bg-gradient-to-r from-[#FF6A00] to-[#FFC107] text-white flex items-center justify-center shadow-md">
            <Search size={16} />
          </button>
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
          {chips.map(c => (
            <button key={c} onClick={() => nav(`/repair?q=${encodeURIComponent(c)}`)} className="flex-shrink-0 bg-white border border-[#FFE0A5] rounded-full px-3 py-1.5 text-xs flex items-center gap-1 text-[#8a5a1f] font-semibold">
              <Sparkles size={12} className="text-[#FF6A00]" /> {c}
            </button>
          ))}
        </div>
      </div>

      {/* Hero banner slider */}
      {banners.length > 0 && (
        <div className="px-4 mt-4">
          <div className="relative rounded-3xl overflow-hidden shadow-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.4 }}
                className={`bg-gradient-to-r ${banners[slide].gradient} p-5 pr-32 min-h-[170px] relative shine overflow-hidden`}
              >
                <div className="text-[10px] uppercase tracking-[0.15em] font-black bg-white/25 backdrop-blur rounded-full inline-block px-3 py-1 text-white">JAMMU · OFFER</div>
                <h2 className="text-white text-2xl font-black mt-2 leading-tight max-w-[70%]">{banners[slide].title}</h2>
                {banners[slide].subtitle && <p className="text-white/90 text-xs mt-1 max-w-[70%]">{banners[slide].subtitle}</p>}
                <button data-testid="banner-cta" onClick={() => bannerClick(banners[slide])} className="mt-3 bg-white text-[#111] font-black text-sm rounded-full px-5 py-2 shadow-lg">{banners[slide].cta_text} →</button>
                {banners[slide].image && (
                  <img src={banners[slide].image} alt="" className="absolute -right-6 top-1/2 -translate-y-1/2 w-40 h-40 object-cover rounded-full border-4 border-white/40" onError={(e)=>{e.target.style.display='none';}} />
                )}
              </motion.div>
            </AnimatePresence>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
              {banners.map((_, i) => (
                <button key={i} onClick={()=>setSlide(i)} data-testid={`banner-dot-${i}`} className={`h-1.5 rounded-full transition-all ${i===slide ? "bg-white w-6" : "bg-white/50 w-1.5"}`}/>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Action tiles */}
      <div className="px-4 mt-4 grid grid-cols-2 gap-3">
        <motion.button whileTap={{ scale: 0.96 }} data-testid="repair-tile" onClick={() => nav("/repair")} className="relative overflow-hidden bg-gradient-to-br from-[#FF6A00] via-[#FF4B1F] to-[#FFC107] text-white rounded-3xl p-5 text-left shadow-xl shadow-orange-500/30 lift">
          <div className="w-11 h-11 rounded-2xl bg-white/25 backdrop-blur flex items-center justify-center mb-16">
            <Wrench size={20} />
          </div>
          <div className="text-xl font-black leading-tight">Repair<br/>My Phone</div>
          <div className="text-xs text-white/90 mt-1 font-semibold">Doorstep in 30 mins</div>
          <Zap className="absolute -right-2 -bottom-2 text-yellow-300/70" size={80} fill="currentColor"/>
        </motion.button>
        <motion.button whileTap={{ scale: 0.96 }} data-testid="shop-tile" onClick={() => nav("/shop")} className="relative overflow-hidden bg-gradient-to-br from-[#111] via-[#333] to-[#FFC107] text-white rounded-3xl p-5 text-left shadow-xl shadow-black/30 lift">
          <div className="w-11 h-11 rounded-2xl bg-white/25 backdrop-blur flex items-center justify-center mb-16">
            <ShoppingBag size={20} />
          </div>
          <div className="text-xl font-black leading-tight">Shop<br/>Accessories</div>
          <div className="text-xs text-white/90 mt-1 font-semibold">Same day delivery</div>
          <Sparkles className="absolute -right-2 -bottom-2 text-yellow-300/70" size={70} />
        </motion.button>
      </div>

      {/* Trust badges */}
      <div className="px-4 mt-4 grid grid-cols-4 gap-2">
        {[
          { icon: Zap, label: "30 min", sub: "Service" },
          { icon: Shield, label: "6-mo", sub: "Warranty" },
          { icon: Award, label: "Genuine", sub: "Parts" },
          { icon: Truck, label: "Doorstep", sub: "Pickup" },
        ].map((b, i) => {
          const Icon = b.icon;
          return (
            <div key={i} className="bg-white rounded-2xl p-2.5 shadow-sm text-center lift">
              <div className="w-9 h-9 mx-auto rounded-xl bg-gradient-to-r from-[#FF6A00] to-[#FFC107] flex items-center justify-center text-white mb-1"><Icon size={16}/></div>
              <div className="text-[11px] font-black text-[#111]">{b.label}</div>
              <div className="text-[9px] text-gray-500 font-semibold uppercase">{b.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Orders tracker */}
      {orders.length > 0 && (
        <div className="px-4 mt-5">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-black text-[#111]">Track your orders</h2>
            <button onClick={() => nav("/orders")} className="text-[#FF6A00] text-sm font-bold">View all</button>
          </div>
          <div className="space-y-2">
            {orders.map(o => (
              <button key={o.id} onClick={() => nav(`/orders/${o.id}`)} data-testid={`order-card-${o.id}`} className="w-full bg-white rounded-2xl p-3 flex items-center gap-3 shadow-sm lift">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-r from-[#FF6A00] to-[#FFC107] text-white flex items-center justify-center"><Clock size={18}/></div>
                <div className="flex-1 text-left">
                  <div className="font-bold text-sm">#{o.id.slice(0, 8)}</div>
                  <div className="text-xs text-gray-500">{o.items.length} item(s) · ₹{o.total}</div>
                </div>
                <span className={`text-xs rounded-full px-2.5 py-1 font-black capitalize ${o.status==="completed" ? "bg-emerald-100 text-emerald-700" : "bg-yellow-100 text-yellow-800"}`}>{o.status}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Popular products */}
      <div className="px-4 mt-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-black text-[#111]">Popular accessories</h2>
          <button onClick={() => nav("/shop")} className="text-[#FF6A00] text-sm font-bold flex items-center gap-1">See all <ChevronRight size={14}/></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {products.slice(0, 4).map(p => (
            <button key={p.id} onClick={() => nav(`/shop/${p.id}`)} data-testid={`home-product-${p.id}`} className="bg-white rounded-2xl p-2 text-left shadow-sm lift">
              <div className="aspect-square bg-[#FFF3D9] rounded-xl overflow-hidden mb-2">
                {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" onError={(e)=>{e.target.src="https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=400";}}/>}
              </div>
              <div className="text-[10px] uppercase tracking-wide text-gray-500 font-bold">{p.category}</div>
              <div className="text-sm font-black truncate">{p.name}</div>
              <div className="text-[#FF6A00] font-black text-sm mt-0.5">₹{p.price}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Reviews */}
      {reviews.length > 0 && (
        <div className="mt-6">
          <div className="px-4 flex justify-between items-center mb-3">
            <h2 className="text-lg font-black text-[#111]">What Jammu says</h2>
            <div className="flex items-center gap-1 text-sm font-black text-[#FF6A00]"><Star size={14} fill="currentColor"/> 4.9</div>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-2">
            {reviews.map(r => (
              <div key={r.id} className="min-w-[260px] max-w-[260px] bg-white rounded-2xl p-4 shadow-sm border border-[#FFE7B8]">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-[#FF6A00] to-[#FFC107] text-white flex items-center justify-center font-black">{r.name[0]}</div>
                  <div>
                    <div className="font-black text-sm">{r.name}</div>
                    <div className="text-[10px] text-gray-500">{r.city}</div>
                  </div>
                  <div className="ml-auto flex text-yellow-500">
                    {Array.from({length:r.rating}).map((_,i)=><Star key={i} size={12} fill="currentColor"/>)}
                  </div>
                </div>
                <p className="text-xs text-gray-600 mt-2 leading-relaxed line-clamp-4">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <div className="px-4 mt-6">
          <h2 className="text-lg font-black text-[#111] mb-3">Common questions</h2>
          <div className="space-y-2">
            {faqs.slice(0, 4).map((f, i) => (
              <div key={f.id} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <button data-testid={`faq-${i}`} onClick={()=>setOpenFaq(openFaq===f.id ? null : f.id)} className="w-full p-4 flex items-center justify-between text-left">
                  <div className="font-bold text-sm pr-3">{f.question}</div>
                  <ChevronRight className={`text-[#FF6A00] transition-transform ${openFaq===f.id ? "rotate-90" : ""}`} size={18}/>
                </button>
                {openFaq === f.id && <div className="px-4 pb-4 text-xs text-gray-600 leading-relaxed">{f.answer}</div>}
              </div>
            ))}
            <button onClick={()=>nav("/legal/faq")} className="w-full text-center text-[#FF6A00] font-bold text-sm py-2">View all FAQs →</button>
          </div>
        </div>
      )}

      {/* Contact CTA */}
      <div className="px-4 mt-6 grid grid-cols-2 gap-3">
        <a href="tel:+919000000000" className="bg-[#111] text-white rounded-2xl p-4 flex items-center gap-3 shadow-lg lift">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><Phone size={18}/></div>
          <div><div className="text-xs opacity-70">Call us</div><div className="font-black text-sm">Support</div></div>
        </a>
        <button onClick={()=>document.querySelector('[data-testid=chat-fab]')?.click()} className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl p-4 flex items-center gap-3 shadow-lg lift">
          <div className="w-10 h-10 rounded-xl bg-white/25 flex items-center justify-center"><MessageCircle size={18}/></div>
          <div className="text-left"><div className="text-xs opacity-90">Live Chat</div><div className="font-black text-sm">Instant help</div></div>
        </button>
      </div>
    </div>
  );
}
