export default function SectionHeading({ title, description, action }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}</div>
    {action}
  </div>;
}
