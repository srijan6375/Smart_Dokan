import {useEffect,useState} from "react";
import {IndianRupee,ShoppingBag,Package,TrendingUp} from "lucide-react";
import api from "../../api/api";
import StatCard from "../../components/StatCard";
import SectionHeading from "../../components/SectionHeading";

export default function ShopDashboard() {
  const [report,setReport]=useState(null); const [error,setError]=useState("");
  useEffect(()=>{api.get("/shop/reports",{params:{from:new Date(new Date().setHours(0,0,0,0)).toISOString()}}).then(r=>{const x=r.data.data.summary;setReport({todaySales:x.revenue,billCount:x.salesCount,productCount:r.data.data.stock.filter(b=>Number(b.quantity)>0).length,estimatedProfit:x.estimatedGrossProfit,lowStockCount:x.lowStockCount,expiringBatchCount:x.expiringBatchCount})}).catch(()=>setError("Shop report API is not connected yet."));},[]);
  const stats=[
    {title:"Today's sales",value:report?.todaySales!=null?`₹${Number(report.todaySales).toLocaleString("en-IN")}`:"—",icon:IndianRupee,color:"blue"},
    {title:"Bills generated",value:report?.billCount??"—",icon:ShoppingBag,color:"green"},
    {title:"Products in stock",value:report?.productCount??"—",icon:Package,color:"purple"},
    {title:"Estimated profit",value:report?.estimatedProfit!=null?`₹${Number(report.estimatedProfit).toLocaleString("en-IN")}`:"—",icon:TrendingUp,color:"orange"}
  ];
  return <div><SectionHeading title="Shop dashboard" description="Your sales, stock and daily business performance."/>
    {error&&<p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error} Report values will load when the API is ready.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(s=><StatCard key={s.title} {...s}/>)}</div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="dashboard-card"><h3 className="font-bold">Inventory attention</h3><p className="mt-1 text-sm text-slate-500">Items that may need action.</p>
        <div className="mt-5 space-y-3"><div className="flex items-center justify-between rounded-xl bg-orange-50 p-4"><div><p className="text-sm font-semibold text-orange-900">Low-stock products</p><p className="mt-1 text-xs text-orange-700">Check available shop stock</p></div><span className="font-bold text-orange-700">{report?.lowStockCount??"—"}</span></div>
        <div className="flex items-center justify-between rounded-xl bg-red-50 p-4"><div><p className="text-sm font-semibold text-red-900">Expiring batches</p><p className="mt-1 text-xs text-red-700">Review expiry dates</p></div><span className="font-bold text-red-700">{report?.expiringBatchCount??"—"}</span></div></div>
      </div>
      <div className="dashboard-card"><h3 className="font-bold">Business operations</h3><div className="mt-5 grid grid-cols-2 gap-3">{[["Manage inventory","/shop/inventory"],["Open billing","/shop/sales"],["Customer orders","/shop/orders"],["Shop payments","/shop/payments"]].map(([label,path])=><a key={path} href={path} className="rounded-xl border border-slate-200 p-4 text-sm font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50">{label}</a>)}</div></div>
    </div>
  </div>;
}
