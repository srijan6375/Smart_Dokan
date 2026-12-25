import { NavLink } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingCart, Warehouse, ArrowLeftRight, Users, Truck, CreditCard, BarChart3, Settings, Store, ClipboardList, ChefHat } from "lucide-react";

const menus = {
  CENTRAL_MANAGER: [
    ["Overview", "/central", LayoutDashboard], ["Shops & Users", "/central/shops", Store], ["Public website", "/central/website", Store],
    ["Warehouse", "/central/warehouse", Warehouse], ["Add stock", "/central/setup", Package], ["Products", "/central/products", Package],
    ["Suppliers", "/central/suppliers", Users], ["Transfers", "/central/transfers", ArrowLeftRight],
    ["Subscriptions", "/central/subscriptions", CreditCard], ["Reports", "/central/reports", BarChart3]
  ],
  SHOPKEEPER: [
    ["Overview", "/shop", LayoutDashboard], ["Inventory", "/shop/inventory", Warehouse], ["Godown & customers", "/shop/stock", ArrowLeftRight], ["Staff", "/shop/staff", Users], ["Logo & featured", "/shop/extras", Store], ["Receipts", "/shop/receipts", ClipboardList],
    ["Products", "/shop/products", Package], ["Recipes", "/shop/recipes", ChefHat], ["Sales / POS", "/shop/sales", ShoppingCart],
    ["Orders", "/shop/orders", ClipboardList], ["Transfers", "/shop/transfers", ArrowLeftRight],
    ["Delivery", "/shop/delivery", Truck], ["Payments", "/shop/payments", CreditCard],
    ["Reports", "/shop/reports", BarChart3], ["Settings", "/shop/settings", Settings]
  ],
  CUSTOMER: [["Browse shops", "/customer", Store], ["My orders", "/customer/orders", ClipboardList], ["My profile", "/customer/profile", Users]],
  DELIVERY_PERSONNEL: [["My dashboard", "/delivery", LayoutDashboard], ["Assignments", "/delivery/assignments", Truck], ["Earnings", "/delivery/earnings", CreditCard]]
};

export const staffPaths = {
  INVENTORY_MANAGER: ["/shop/inventory", "/shop/products", "/shop/recipes", "/shop/transfers", "/shop/stock"],
  SALES_MANAGER: ["/shop/sales", "/shop/orders", "/shop/receipts", "/shop/payments"]
};
export default function Sidebar({ role, staffRole }) {
  return <aside className="flex w-64 shrink-0 flex-col border-r border-white/70 bg-white/90 shadow-[12px_0_40px_rgba(15,23,42,.035)] backdrop-blur-xl">
    <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
      <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-teal-500 text-white shadow-lg shadow-indigo-200"><Store size={21} /></div>
      <div><h1 className="text-lg font-extrabold">StockMate</h1><p className="text-xs text-slate-400">Shop management</p></div>
    </div>
    <nav className="flex-1 space-y-1 overflow-y-auto p-4">
      <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">Workspace</p>
      {[...(menus[role] || []), ...(role === "CUSTOMER" ? [] : [["My profile", "/profile", Users]])].filter(x => !staffRole || x[1] === "/profile" || staffPaths[staffRole].includes(x[1])).map(([label, path, Icon]) => <NavLink key={path} to={path} className={({isActive}) => `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${isActive ? "bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-700 shadow-sm ring-1 ring-indigo-100" : "text-slate-500 hover:translate-x-1 hover:bg-slate-50 hover:text-slate-900"}`}>
        <Icon size={19} />{label}
      </NavLink>)}
    </nav>
    <div className="border-t border-slate-100 p-4"><div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-700">{(staffRole || role).replaceAll("_", " ")}</p>
      <p className="mt-1 text-xs text-slate-400">StockMate workspace</p>
    </div></div>
  </aside>;
}
