import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Boxes, Package, RefreshCw, Search, Warehouse, X } from "lucide-react";
import api from "../../api/api";
import SectionHeading from "../../components/SectionHeading";

const emptyForm = { productId: "", locationId: "", direction: "IN", quantity: "1", unitCost: "0", batchNumber: "", expiryDate: "", reason: "New stock received" };
const number = (value) => Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 3 });

export default function Inventory() {
  const [data, setData] = useState({ balances: [], locations: [], catalogue: [] });
  const [dashboard, setDashboard] = useState(null);
  const [search, setSearch] = useState("");
  const [locationId, setLocationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAdjust, setShowAdjust] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function loadInventory() {
    setLoading(true); setError("");
    try {
      const [inventoryRes, dashboardRes] = await Promise.all([
        api.get("/shop/inventory", { params: { search: search || undefined, locationId: locationId || undefined } }),
        api.get("/shop/inventory/dashboard")
      ]);
      setData(inventoryRes.data.data);
      setDashboard(dashboardRes.data.data);
      setForm((old) => ({ ...old, locationId: old.locationId || inventoryRes.data.data.locations?.[0]?.id || "", productId: old.productId || inventoryRes.data.data.catalogue?.[0]?.id || "" }));
    } catch (e) { setError(e.response?.data?.message || "Could not load shop inventory."); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadInventory(); }, [search, locationId]);

  const lowStock = dashboard?.summary?.lowStockCount || 0;
  const visibleRows = useMemo(() => data.balances || [], [data.balances]);
  async function submitAdjustment(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      await api.post("/shop/inventory/adjustments", { ...form, quantity: Number(form.quantity), unitCost: Number(form.unitCost) });
      setNotice(form.direction === "IN" ? "Stock received and recorded successfully." : "Stock reduction recorded successfully.");
      setShowAdjust(false); setForm((old) => ({ ...emptyForm, locationId: old.locationId, productId: old.productId }));
      await loadInventory();
    } catch (e) { setError(e.response?.data?.message || "Stock adjustment failed."); }
    finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <SectionHeading title="Shop inventory" description="Track stock by storage location, receive goods and record adjustments." action={<button onClick={() => setShowAdjust(true)} className="primary-button"><Package size={17}/> Stock adjustment</button>} />
    {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    {notice && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Products in stock", value: dashboard?.summary?.productCount ?? "—", icon: Package, tint: "bg-indigo-50 text-indigo-600" },
        { label: "Total units", value: number(dashboard?.summary?.totalUnits), icon: Boxes, tint: "bg-cyan-50 text-cyan-600" },
        { label: "Storage locations", value: dashboard?.summary?.locationCount ?? "—", icon: Warehouse, tint: "bg-violet-50 text-violet-600" },
        { label: "Low-stock alerts", value: lowStock, icon: AlertTriangle, tint: "bg-amber-50 text-amber-600" }
      ].map((item) => <div key={item.label} className="dashboard-card group transition duration-300 hover:-translate-y-1 hover:shadow-lg"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">{item.label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{item.value}</p></div><div className={`rounded-2xl p-3 ${item.tint}`}><item.icon size={21}/></div></div></div>)}
    </div>
    <div className="dashboard-card">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div><h2 className="text-lg font-bold text-slate-900">Stock by location</h2><p className="mt-1 text-sm text-slate-500">Balances are isolated to your shop account.</p></div>
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2"><Search size={16} className="text-slate-400"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product or SKU" className="w-44 bg-transparent text-sm outline-none"/></label>
          <select value={locationId} onChange={(e) => setLocationId(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"><option value="">All locations</option>{data.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</select>
          <button onClick={loadInventory} className="rounded-xl border border-slate-200 px-3 py-2 text-slate-600 transition hover:bg-slate-50" title="Refresh"><RefreshCw size={16}/></button>
        </div>
      </div>
      {loading ? <div className="py-14 text-center text-sm text-slate-500">Loading your inventory…</div> : visibleRows.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 py-14 text-center"><Boxes className="mx-auto mb-3 text-slate-300" size={30}/><p className="font-semibold text-slate-700">No stock records found</p><p className="mt-1 text-sm text-slate-500">Add an incoming stock adjustment to start recording stock.</p></div> :
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="pb-3 font-semibold">Product</th><th className="pb-3 font-semibold">SKU</th><th className="pb-3 font-semibold">Location</th><th className="pb-3 font-semibold">Quantity</th><th className="pb-3 font-semibold">Type</th><th className="pb-3 font-semibold">Stock status</th></tr></thead><tbody>{visibleRows.map((row) => { const quantity = Number(row.quantity); const low = quantity <= 5; return <tr key={row.id} className="border-b border-slate-50 transition hover:bg-slate-50/80"><td className="py-4"><p className="font-semibold text-slate-800">{row.product.name}</p><p className="mt-0.5 text-xs text-slate-400">{row.product.baseUnit}</p></td><td className="py-4 text-slate-500">{row.product.sku || "—"}</td><td className="py-4 text-slate-600">{row.location.name}</td><td className="py-4 font-bold tabular-nums text-slate-800">{number(quantity)} <span className="font-normal text-slate-400">{row.product.baseUnit}</span></td><td className="py-4 text-slate-500">{row.product.type.replaceAll("_", " ")}</td><td className="py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${low ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{low ? "Low stock" : "In stock"}</span></td></tr>; })}</tbody></table></div>}
    </div>
    {dashboard?.expiryAlerts?.length > 0 && <div className="dashboard-card"><div className="mb-4 flex items-center gap-2"><AlertTriangle className="text-amber-500" size={19}/><div><h2 className="font-bold text-slate-900">Expiry watch</h2><p className="text-xs text-slate-500">Batches expiring within the next 30 days or already expired.</p></div></div><div className="grid gap-3 md:grid-cols-2">{dashboard.expiryAlerts.map((batch) => <div key={batch.id} className="flex items-center justify-between rounded-xl bg-amber-50/70 p-3"><div><p className="font-semibold text-slate-800">{batch.product.name}</p><p className="text-xs text-slate-500">{batch.location.name} · Batch {batch.batchNumber || "—"}</p></div><p className="text-sm font-semibold text-amber-700">{batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString("en-IN") : "No date"}</p></div>)}</div></div>}
    {showAdjust && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowAdjust(false); }}><div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-start justify-between"><div><h2 className="text-xl font-bold text-slate-900">Record stock movement</h2><p className="mt-1 text-sm text-slate-500">Incoming stock creates a batch; outgoing stock consumes earliest-expiry batches first.</p></div><button onClick={() => setShowAdjust(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={19}/></button></div>
      <form onSubmit={submitAdjustment} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Product<select required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5">{data.catalogue.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.baseUnit})</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Storage location<select required value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5">{data.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Movement<select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"><option value="IN">Receive stock</option><option value="OUT">Reduce / waste stock</option></select></label>
        <label className="text-sm font-medium text-slate-700">Quantity<input required min="0.001" step="0.001" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label>
        {form.direction === "IN" && <><label className="text-sm font-medium text-slate-700">Unit cost (₹)<input required min="0" step="0.01" type="number" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label><label className="text-sm font-medium text-slate-700">Batch number (optional)<input value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label><label className="text-sm font-medium text-slate-700">Expiry date (optional)<input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label></>}
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Reason<input required minLength="3" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="e.g. Supplier delivery, damaged goods, wastage" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label>
        <div className="flex justify-end gap-2 pt-2 sm:col-span-2"><button type="button" onClick={() => setShowAdjust(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button disabled={saving || !data.locations.length || !data.catalogue.length} className="primary-button disabled:opacity-50">{saving ? "Saving…" : form.direction === "IN" ? <><ArrowDownToLine size={16}/> Record incoming</> : <><ArrowUpFromLine size={16}/> Record reduction</>}</button></div>
      </form></div></div>}
  </div>;
}
