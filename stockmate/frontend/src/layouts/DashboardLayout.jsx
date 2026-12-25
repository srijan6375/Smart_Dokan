import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Sidebar, { staffPaths } from "../components/Sidebar";
import Header from "../components/Header";
import { useAuth } from "../context/AuthContext";

export default function DashboardLayout() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const rawTitle = location.pathname.split("/").filter(Boolean).pop() || "Dashboard";
  const title = rawTitle.replaceAll("-", " ").replace(/^./, c => c.toUpperCase());

  const allowed = !user.staffRole || [...staffPaths[user.staffRole], "/profile"].includes(location.pathname);
  return <div className="flex min-h-screen bg-slate-50">
    <div className="hidden lg:block"><Sidebar role={user.role} staffRole={user.staffRole} /></div>
    {mobileMenuOpen && <div className="fixed inset-0 z-40 flex lg:hidden">
      <button className="absolute inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation" />
      <div className="relative z-10 flex" onClick={e => e.target.closest("a") && setMobileMenuOpen(false)}><Sidebar role={user.role} staffRole={user.staffRole} /></div>
    </div>}
    <main className="min-w-0 flex-1">
      <Header title={title} onMenuClick={() => setMobileMenuOpen(true)} />
      <div className="p-5 md:p-8">{allowed ? <Outlet /> : <Navigate to={staffPaths[user.staffRole][0]} replace />}</div>
    </main>
  </div>;
}
