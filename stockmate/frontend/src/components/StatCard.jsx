export default function StatCard({ title, value, change, icon: Icon, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600"
  };
  return <div className="dashboard-card">
    <div className="flex items-start justify-between">
      <div><p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="mt-3 text-2xl font-extrabold text-slate-900">{value}</h3>
        {change && <p className="mt-2 text-xs font-medium text-emerald-600">{change}</p>}
      </div>
      {Icon && <div className={`rounded-xl p-3 ${colors[color]}`}><Icon size={21} /></div>}
    </div>
  </div>;
}
