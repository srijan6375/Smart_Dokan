import { useEffect, useState } from "react";
import api from "../api/api";
const box = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm";
const msgOf = e => e.response?.data?.message || "Request failed";

function Form({ title, fields, onSave }) {
  const [v, setV] = useState({}), [msg, setMsg] = useState("");
  const save = async () => { try { await onSave(v); setMsg("Saved"); setV({}); } catch (e) { setMsg(msgOf(e)); } };
  return <div className="dashboard-card space-y-2"><h3 className="font-bold">{title}</h3>
    {fields.map(([k, label, options]) => options
      ? <select key={k} aria-label={label} className={box} value={v[k] || ""} onChange={e => setV({ ...v, [k]: e.target.value })}><option value="">{label}</option>{options.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
      : <input key={k} title={label} aria-label={label} placeholder={label} type={k.endsWith("Date") ? "date" : k === "password" ? "password" : "text"} className={box} value={v[k] || ""} onChange={e => setV({ ...v, [k]: e.target.value })} />)}
    <button onClick={save} className="rounded-xl bg-blue-600 px-4 py-2 text-sm text-white">{title}</button><p role="status" className="text-sm">{msg}</p></div>;
}

export function CentralSetupPage() {
  const [d, setD] = useState({ products: [], suppliers: [], warehouses: [] });
  const url = k => "/central/warehouse/" + k;
  const load = () => Promise.all(["products", "suppliers", "warehouses"].map(k => api.get(url(k), { params: { limit: 100 } }))).then(rs => { const [products, suppliers, warehouses] = rs.map(r => r.data.data?.items || r.data.data || r.data.items || []); setD({ products, suppliers, warehouses }); }).catch(() => {});
  useEffect(() => { load(); }, []);
  const post = async (k, body) => { const r = await api.post(url(k), body); load(); return r.data.data || r.data; };
  const opts = a => a.map(x => [x.id, x.name]);
  const locations = d.warehouses.flatMap(w => (w.locations || []).map(l => [l.id, `${w.name}: ${l.name}`]));
  return <div className="grid gap-4 md:grid-cols-2">
    <Form title="Add warehouse" fields={[["name", "Warehouse name"], ["address", "Address"]]} onSave={async v => { const w = await post("warehouses", v); await post("locations", { warehouseId: w.id, name: "Main store" }); }} />
    <Form title="Add supplier" fields={[["name", "Supplier name"], ["phone", "Phone"]]} onSave={v => post("suppliers", v)} />
    <Form title="Add product" fields={[["name", "Product name"], ["sku", "SKU"], ["category", "Category"], ["type", "Type", ["RAW_MATERIAL", "READY_MADE", "PREPARED"].map(x => [x, x])], ["baseUnit", "Unit (kg, pcs)"]]} onSave={v => post("products", v)} />
    <Form title="Receive purchase" fields={[["supplierId", "Supplier", opts(d.suppliers)], ["locationId", "Store", locations], ["productId", "Product", opts(d.products)], ["quantity", "Quantity"], ["unitCost", "Unit cost"], ["invoiceNo", "Invoice number"], ["manufacturedDate", "Manufacturing date"], ["expiryDate", "Expiry date"]]} onSave={({ supplierId, locationId, invoiceNo, ...item }) => post("purchases", { supplierId, locationId, invoiceNo, items: [item] })} />
  </div>;
}

export function ShopStockPage() {
  const [locations, setL] = useState([]), [customers, setC] = useState([]);
  const load = () => api.get("/account/locations").then(r => setL(r.data.data));
  useEffect(() => { load(); api.get("/account/customers").then(r => setC(r.data.data)); }, []);
  const stock = locations.flatMap(l => l.balances.map(b => [`${l.id}|${b.productId}`, `${l.name}: ${b.product.name} (${Number(b.quantity)})`]));
  return <div className="grid gap-4 md:grid-cols-2">
    <Form title="Move stock" fields={[["item", "From godown or counter", stock], ["quantity", "Quantity"]]} onSave={async v => { const [fromId, productId] = (v.item || "|").split("|"); await api.post("/account/move", { fromId, productId, quantity: v.quantity }); load(); }} />
    <div className="dashboard-card text-sm"><h3 className="font-bold">Customers</h3>{customers.map((c, i) => <p key={i} className="mt-2">{c.name}, {c.phone || c.email}: {c.orders} order(s), ₹{c.total.toFixed(2)}</p>)}{!customers.length && <p className="mt-2 text-slate-500">Customers appear after their first order.</p>}</div>
  </div>;
}

const btn = "rounded-lg border px-3 py-1 text-sm";
function useData(path) {
  const [data, setData] = useState(null), [error, setError] = useState("");
  const load = () => api.get(path).then(r => setData(r.data.data)).catch(e => setError(msgOf(e)));
  useEffect(() => { load(); }, []);
  return [data, load, error];
}
export function StaffPage() {
  const [rows, load, error] = useData("/account/staff");
  return <div className="grid gap-4 md:grid-cols-2">
    <Form title="Add staff" fields={[["name", "Name"], ["email", "Email"], ["password", "Password (8+ characters)"], ["role", "Role", [["INVENTORY_MANAGER", "Inventory Manager"], ["SALES_MANAGER", "Sales Manager"]]]]} onSave={async v => { await api.post("/account/staff", v); load(); }} />
    <div className="dashboard-card text-sm">{error}{rows?.map(u => <p key={u.id} className="mb-2 flex justify-between gap-2">{u.name}, {u.role.replace("_", " ").toLowerCase()}<button className={btn} onClick={() => api.patch(`/account/staff/${u.id}`, { isActive: !u.isActive }).then(load)}>{u.isActive ? "Deactivate" : "Activate"}</button></p>)}{rows && !rows.length && "No staff yet."}</div></div>;
}
export function ExtrasPage() {
  const [d, load, error] = useData("/account/extras");
  return <div className="grid gap-4 md:grid-cols-2">
    <Form title="Save logo" fields={[["logoUrl", "Logo image URL (https)"]]} onSave={v => api.put("/account/logo", { logoUrl: v.logoUrl || "" }).then(load)} />
    <div className="dashboard-card text-sm"><h3 className="font-bold">Featured products</h3>{error}{d?.website?.logoUrl && <img src={d.website.logoUrl} alt="Current logo" className="my-2 h-12" />}{d?.products.map(x => <label key={x.id} className="mt-2 flex gap-2"><input type="checkbox" checked={x.isFeatured} onChange={e => api.patch("/account/featured", { productId: x.productId, isFeatured: e.target.checked }).then(load)} />{x.product.name}{x.product.category && ` (${x.product.category})`}</label>)}</div></div>;
}
const esc = v => String(v).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
function print(s) {
  const w = window.open("", "_blank", "width=380,height=600"); if (!w) return;
  w.document.write(`<pre>Receipt ${esc(s.invoiceNo)}\n${new Date(s.createdAt).toLocaleString()}\n\n${s.items.map(i => `${esc(i.product?.name || i.productId)} x ${Number(i.quantity)}`).join("\n")}\n\nTax ₹${Number(s.tax).toFixed(2)}\nDiscount ₹${Number(s.discount).toFixed(2)}\nTotal ₹${Number(s.total).toFixed(2)}</pre>`);
  w.document.close(); w.print();
}
export function ReceiptsPage() {
  const [rows, , error] = useData("/shop/sales");
  return <div className="dashboard-card text-sm">{error}{rows?.map(s => <p key={s.id} className="mb-2 flex justify-between gap-2">{s.invoiceNo}, ₹{Number(s.total).toFixed(2)}<button className={btn} onClick={() => print(s)}>Print receipt</button></p>)}{rows && !rows.length && "No sales yet."}</div>;
}
