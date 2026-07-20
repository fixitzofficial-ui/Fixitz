import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./lib/auth";
import { MobileContainer } from "./components/MobileContainer";
import BottomNav from "./components/BottomNav";
import ChatFab from "./components/ChatFab";
import WhatsAppFab from "./components/WhatsAppFab";
import SplashScreen from "./components/SplashScreen";
import Auth from "./pages/Auth";
import Home from "./pages/Home";
import RepairFlow from "./pages/RepairFlow";
import OrderSuccess from "./pages/OrderSuccess";
import { OrdersList, OrderDetail } from "./pages/Orders";
import { ShopList, ProductDetail, Cart } from "./pages/Shop";
import { Profile, WalletPage, Wishlist, Addresses, Coupons, ReferEarn, Notifications } from "./pages/Profile";
import Legal from "./pages/Legal";
import Admin from "./pages/Admin";
import Tech from "./pages/Tech";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-6 text-center">Loading...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function AppShell({ children }) {
  const loc = useLocation();
  const hideNav = loc.pathname.startsWith("/auth") || loc.pathname.startsWith("/admin") || loc.pathname.startsWith("/tech") || loc.pathname.startsWith("/success");
  return (
    <MobileContainer>
      {children}
      {!hideNav && <BottomNav />}
      {!hideNav && <ChatFab />}
      {!hideNav && <WhatsAppFab />}
    </MobileContainer>
  );
}

function Routing() {
  return (
    <AppShell>
      <Routes>
        <Route path="/auth" element={<Auth/>} />
        <Route path="/" element={<Protected><Home/></Protected>} />
        <Route path="/repair" element={<Protected><RepairFlow/></Protected>} />
        <Route path="/success/:id" element={<Protected><OrderSuccess/></Protected>} />
        <Route path="/orders" element={<Protected><OrdersList/></Protected>} />
        <Route path="/orders/:id" element={<Protected><OrderDetail/></Protected>} />
        <Route path="/shop" element={<Protected><ShopList/></Protected>} />
        <Route path="/shop/:id" element={<Protected><ProductDetail/></Protected>} />
        <Route path="/cart" element={<Protected><Cart/></Protected>} />
        <Route path="/profile" element={<Protected><Profile/></Protected>} />
        <Route path="/wallet" element={<Protected><WalletPage/></Protected>} />
        <Route path="/profile/addresses" element={<Protected><Addresses/></Protected>} />
        <Route path="/profile/wishlist" element={<Protected><Wishlist/></Protected>} />
        <Route path="/profile/coupons" element={<Protected><Coupons/></Protected>} />
        <Route path="/profile/refer" element={<Protected><ReferEarn/></Protected>} />
        <Route path="/notifications" element={<Protected><Notifications/></Protected>} />
        <Route path="/legal/:section" element={<Legal/>} />
        <Route path="/admin" element={<Protected><Admin/></Protected>} />
        <Route path="/tech" element={<Protected><Tech/></Protected>} />
        <Route path="*" element={<Navigate to="/" replace/>} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  const [splash, setSplash] = useState(true);
  useEffect(() => { const t = setTimeout(() => setSplash(false), 1800); return () => clearTimeout(t); }, []);
  return (
    <AuthProvider>
      <BrowserRouter>
        {splash && <SplashScreen/>}
        <Routing/>
        <Toaster position="top-center" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}
