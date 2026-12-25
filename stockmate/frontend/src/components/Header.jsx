import HeaderTools from "./HeaderTools";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Header({ title, onMenuClick }) {
  const { user, logout } = useAuth();
  return <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/70 bg-white/75 px-5 shadow-[0_6px_24px_rgba(15,23,42,.025)] backdrop-blur-xl md:px-8">
    <div className="flex items-center gap-3">
      <button onClick={onMenuClick} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation">☰</button>
      <div><h2 className="font-bold text-slate-900">{title}</h2><p className="hidden text-xs text-slate-400 sm:block">Welcome back to StockMate</p></div>
    </div>
    <div className="flex items-center gap-3">
      <HeaderTools />
      <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 sm:flex">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 font-bold text-blue-700">{user?.name?.charAt(0)?.toUpperCase() || "U"}</div>
        <div><p className="max-w-32 truncate text-sm font-semibold">{user?.name || "User"}</p><p className="text-xs text-slate-400">{user?.role?.replaceAll("_", " ")}</p></div>
      </div>
      <button onClick={logout} title="Logout" className="rounded-xl p-3 text-slate-500 hover:bg-red-50 hover:text-red-600"><LogOut size={18} /></button>
    </div>
  </header>;
}
