import {useEffect,useState} from "react";
import {Store,Warehouse,CreditCard,Package,ArrowUpRight} from "lucide-react";
import {ResponsiveContainer,AreaChart,Area,XAxis,YAxis,Tooltip,CartesianGrid} from "recharts";
import api from "../../api/api";
import StatCard from "../../components/StatCard";
import SectionHeading from "../../components/SectionHeading";


export default function CentralDashboard() {
  const [growth,setGrowth]=useState([]);useEffect(()=>{api.get("/account/shop-growth").then(r=>setGrowth(r.data.data)).catch(()=>{});},[]);
  const [report,setReport]=useState(null); const [error,setError]=useState("");
  useEffect(()=>{api.get("/central/reports").then(r=>setReport(r.data.data)).catch(()=>setError("Live report endpoint is not connected yet."));},[]);
  const stats=[
    {title:"Registered shops",value:report?.shops??"—",icon:Store,color:"blue"},
    {title:"Stock units",value:report?.stockUnits??"—",icon:Package,color:"purple"},
    {title:"Active subscriptions",value:report?.subscriptions?.find(x=>x.status==="ACTIVE")?._count?.id??"—",icon:CreditCard,color:"green"},
    {title:"POS revenue",value:report?.posRevenue!=null?`₹${Number(report.posRevenue).toLocaleString("en-IN")}`:"—",icon:Warehouse,color:"orange"}
  ];
  return <div><SectionHeading title="Central overview" description="Monitor your shops, central warehouse and subscriptions."/>
    {error&&<p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error} Values will appear when reporting is integrated.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(s=><StatCard key={s.title} {...s}/>)}</div>
    <div className="mt-6 grid gap-6 xl:grid-cols-3">
      <div className="dashboard-card xl:col-span-2"><div className="mb-6 flex items-center justify-between"><div><h3 className="font-bold">Shop growth</h3><p className="mt-1 text-xs text-slate-400">Registered shops, last 6 months</p></div><ArrowUpRight className="text-emerald-600"/></div>
        <div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={growth}><defs><linearGradient id="shopGrowth" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.25}/><stop offset="100%" stopColor="#2563eb" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="shops" stroke="#2563eb" fill="url(#shopGrowth)" strokeWidth={3}/></AreaChart></ResponsiveContainer></div>
      </div>
      <div className="dashboard-card"><h3 className="font-bold">Management shortcuts</h3><div className="mt-4 space-y-3">{[["Manage shops","/central/shops"],["Review stock transfers","/central/transfers"],["Manage subscriptions","/central/subscriptions"],["View reports","/central/reports"]].map(([label,path])=><a key={path} href={path} className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm font-semibold text-slate-700 hover:bg-blue-50">{label}<ArrowUpRight size={17}/></a>)}</div></div>
    </div>
  </div>;
}
