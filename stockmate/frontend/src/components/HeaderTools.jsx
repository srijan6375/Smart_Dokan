import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, Search } from "lucide-react";
import api from "../api/api";
export default function HeaderTools() {
  const [q, setQ] = useState(""), [found, setFound] = useState([]), [alerts, setAlerts] = useState([]), [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setQ(""); setOpen(false); api.get("/account/alerts").then(r => setAlerts(r.data.data)).catch(() => {}); }, [pathname]);
  useEffect(() => { setFound([]); const t = setTimeout(() => q.length > 1 && api.get("/account/search", { params: { q } }).then(r => setFound(r.data.data)).catch(() => {}), 300); return () => clearTimeout(t); }, [q]);
  const list = (rows, empty) => <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border bg-white p-2 text-sm shadow-lg">{rows.length ? rows.map((x, i) => <Link key={i} to={x.link} className="block rounded-lg p-2 hover:bg-slate-100">{x.text}</Link>) : <p className="p-2 text-slate-500">{empty}</p>}</div>;
  return <>
    <div className="relative flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2"><Search size={17} /><input aria-label="Search" className="w-24 bg-transparent text-sm outline-none md:w-36" placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} />{q.length > 1 && list(found, "No matches")}</div>
    <div className="relative"><button onClick={() => setOpen(!open)} className="relative rounded-xl p-3 text-slate-500" aria-label="Notifications"><Bell size={19} />{alerts.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />}</button>{open && list(alerts, "No new alerts")}</div>
  </>;
}
