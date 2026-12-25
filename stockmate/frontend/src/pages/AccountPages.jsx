import { useEffect, useState } from "react";
import api from "../api/api";
const input = "mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm";
export function ProfilePage() {
  const [f, setF] = useState(null), [msg, setMsg] = useState("");
  const fail = e => setMsg(e.response?.data?.message || "Request failed. Try again.");
  useEffect(() => { api.get("/account/profile").then(r => setF(r.data.data)).catch(fail); }, []);
  if (!f) return <p>{msg || "Loading..."}</p>;
  const save = async () => { try { await api.patch("/account/profile", { name: f.name, phone: f.phone, currentPassword: f.currentPassword, newPassword: f.newPassword || undefined }); setMsg("Profile saved."); } catch (e) { fail(e); } };
  return <div className="dashboard-card max-w-lg space-y-4"><p className="text-sm text-slate-500">{f.email}</p>
    {[["name", "Name"], ["phone", "Phone"], ["currentPassword", "Current password"], ["newPassword", "New password (optional)"]].map(([k, l]) => <label key={k} className="block text-sm">{l}<input className={input} type={k.includes("Password") ? "password" : "text"} value={f[k] || ""} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
    <button onClick={save} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Save profile</button><p role="status" className="text-sm">{msg}</p></div>;
}
export function EarningsPage() {
  const [d, setD] = useState(null), [msg, setMsg] = useState("Loading...");
  useEffect(() => { api.get("/account/earnings").then(r => setD(r.data.data)).catch(e => setMsg(e.response?.data?.message || "Could not load earnings.")); }, []);
  if (!d) return <p>{msg}</p>;
  return <div className="dashboard-card"><h3 className="text-2xl font-bold">₹{d.total.toFixed(2)}</h3><p className="text-sm text-slate-500">Estimate: salary ₹{d.salary} + {d.count} deliveries × ₹{d.rate}</p>
    {d.rows.map(a => <p key={a.id} className="mt-2 text-sm">Order {a.orderId}, {a.completedAt ? new Date(a.completedAt).toLocaleDateString() : ""}</p>)}</div>;
}
