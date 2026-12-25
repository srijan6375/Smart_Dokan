import { useEffect, useMemo, useState } from "react";
import { ChefHat, Plus, Trash2, RefreshCw, Layers3, ToggleLeft, ToggleRight, Sparkles } from "lucide-react";
import api from "../../api/api";

const blank = () => ({ productId: "", items: [{ productId: "", quantity: "" }] });
export default function Recipes() {
  const [recipes, setRecipes] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  const [form, setForm] = useState(blank());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const prepared = useMemo(() => catalogue.filter((p) => p.type === "PREPARED"), [catalogue]);
  const ingredients = useMemo(() => catalogue.filter((p) => p.type !== "PREPARED"), [catalogue]);
  const load = async () => {
    setError("");
    try {
      const [r, i] = await Promise.all([api.get("/shop/recipes"), api.get("/shop/inventory")]);
      setRecipes(r.data.data || []);
      setCatalogue(i.data.data?.catalogue || []);
    } catch (e) { setError(e.response?.data?.message || "Could not load recipes and product catalogue."); }
  };
  useEffect(() => { load(); }, []);
  const updateItem = (index, key, value) => setForm((f) => ({ ...f, items: f.items.map((item, i) => i === index ? { ...item, [key]: value } : item) }));
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const payload = { productId: form.productId, items: form.items.map((x) => ({ productId: x.productId, quantity: Number(x.quantity) })) };
      await api.post("/shop/recipes", payload);
      setNotice("New recipe version saved. The previous version is now inactive."); setForm(blank()); await load();
    } catch (e) { setError(e.response?.data?.message || "Could not save recipe."); }
    finally { setBusy(false); }
  };
  const toggle = async (recipe) => {
    setBusy(true); setError(""); setNotice("");
    try { await api.patch(`/shop/recipes/${recipe.id}/active`, { isActive: !recipe.isActive }); setNotice(`Recipe v${recipe.version} ${recipe.isActive ? "deactivated" : "activated"}.`); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not update recipe status."); }
    finally { setBusy(false); }
  };
  const grouped = useMemo(() => {
    const map = new Map();
    recipes.forEach((r) => { if (!map.has(r.productId)) map.set(r.productId, []); map.get(r.productId).push(r); });
    return [...map.values()];
  }, [recipes]);
  return <div className="animate-fade-in space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold tracking-wider text-indigo-600">PREPARATION & COST CONTROL</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Recipe management</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">Define ingredient quantities for prepared products. Recipe versions are preserved so sales can use the correct formula.</p></div><button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5"><RefreshCw size={16}/> Refresh</button></div>
    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}{notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200"><ChefHat size={21}/></div><div><h2 className="font-bold text-slate-900">Create recipe version</h2><p className="text-xs text-slate-500">Saving creates a new version, not an overwrite.</p></div></div>
        <label className="mb-4 block text-sm font-semibold text-slate-700">Prepared product<select required value={form.productId} onChange={(e)=>setForm((f)=>({...f,productId:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 font-normal outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"><option value="">Choose prepared product</option>{prepared.map(p=><option key={p.id} value={p.id}>{p.name} {p.sku?`· ${p.sku}`:""}</option>)}</select></label>
        <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-bold text-slate-800">Ingredients</h3><span className="text-xs text-slate-400">Quantity per 1 product</span></div>
        <div className="space-y-3">{form.items.map((item,index)=><div key={index} className="grid grid-cols-[minmax(0,1fr)_105px_38px] gap-2"><select required value={item.productId} onChange={(e)=>updateItem(index,"productId",e.target.value)} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-indigo-400"><option value="">Select ingredient</option>{ingredients.map(p=><option key={p.id} value={p.id}>{p.name} ({p.baseUnit})</option>)}</select><input required type="number" min="0.001" step="0.001" value={item.quantity} onChange={(e)=>updateItem(index,"quantity",e.target.value)} placeholder="Qty" className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-indigo-400"/><button type="button" disabled={form.items.length===1} onClick={()=>setForm(f=>({...f,items:f.items.filter((_,i)=>i!==index)}))} className="grid place-items-center rounded-xl border border-slate-200 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30" title="Remove ingredient"><Trash2 size={16}/></button></div>)}</div>
        <button type="button" onClick={()=>setForm(f=>({...f,items:[...f.items,{productId:"",quantity:""}]}))} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-dashed border-indigo-300 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"><Plus size={16}/> Add ingredient</button>
        <button disabled={busy||prepared.length===0||ingredients.length===0} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"><Sparkles size={17}/>{busy?"Saving…":"Save new recipe version"}</button>
        {prepared.length===0&&<p className="mt-3 text-xs text-amber-600">Add an active product with type PREPARED to the product catalogue first.</p>}
      </form>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Recipe library</h2><p className="text-xs text-slate-500">{grouped.length} prepared products · {recipes.length} versions</p></div><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><Layers3 size={19}/></div></div>
        {grouped.length===0?<div className="rounded-xl bg-slate-50 p-8 text-center"><ChefHat className="mx-auto mb-3 text-slate-300" size={32}/><p className="font-semibold text-slate-700">No recipes created yet</p><p className="mt-1 text-sm text-slate-500">Create your first recipe using the form.</p></div>:<div className="space-y-4">{grouped.map((versions)=>{const product=versions[0].product;return <div key={product.id} className="rounded-xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-bold text-slate-900">{product.name}</h3><p className="text-xs text-slate-400">{versions.length} version{versions.length===1?"":"s"}</p></div><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">{product.baseUnit}</span></div><div className="mt-3 space-y-2">{versions.map(r=><div key={r.id} className="rounded-lg bg-slate-50 p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-700">Version {r.version} {r.isActive&&<span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700">Active</span>}</span><button disabled={busy} onClick={()=>toggle(r)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-700">{r.isActive?<ToggleRight size={18} className="text-emerald-600"/>:<ToggleLeft size={18}/>} {r.isActive?"Deactivate":"Activate"}</button></div><div className="mt-2 flex flex-wrap gap-1.5">{r.items.map(i=><span key={i.id} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600">{i.product.name}: <b>{i.quantity} {i.product.baseUnit}</b></span>)}</div></div>)}</div></div>})}</div>}
      </section>
    </div>
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-5"><div className="flex gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm"><Sparkles size={19}/></div><div><h3 className="font-bold text-slate-800">Automatic stock deduction</h3><p className="mt-1 text-sm leading-6 text-slate-600">The recipe service now exposes a transaction-safe ingredient consumption function for POS checkout. It checks available stock, consumes unexpired batches using FEFO, updates balances and records RECIPE_CONSUMPTION movements. POS checkout is a separate pending module and has not yet been connected to this function.</p></div></div></div>
  </div>;
}
