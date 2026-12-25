import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Store, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

function dashboardForRole(role) {
  return ({ CENTRAL_MANAGER: "/central", SHOPKEEPER: "/shop", CUSTOMER: "/customer", DELIVERY_PERSONNEL: "/delivery" })[role] || "/login";
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({email:"",password:""});
  const [showPassword,setShowPassword] = useState(false);
  const [error,setError] = useState("");
  const [submitting,setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault(); setError(""); setSubmitting(true);
    try { const user = await login(form.email,form.password); navigate(dashboardForRole(user.role),{replace:true}); }
    catch (err) { setError(err.response?.data?.message || "Unable to sign in. Check your credentials."); }
    finally { setSubmitting(false); }
  }

  return <div className="grid min-h-screen bg-white lg:grid-cols-2">
    <section className="hidden flex-col justify-between bg-slate-950 p-12 text-white lg:flex">
      <div className="flex items-center gap-3"><div className="rounded-xl bg-blue-600 p-3"><Store size={24}/></div><span className="text-2xl font-extrabold">StockMate</span></div>
      <div className="max-w-lg"><p className="mb-4 text-sm font-semibold uppercase tracking-widest text-blue-300">One platform. Every shop.</p>
        <h1 className="text-5xl font-extrabold leading-tight">Run your shop smarter, every day.</h1>
        <p className="mt-6 leading-7 text-slate-300">Manage inventory, track sales, accept customer orders and organize deliveries from one connected workspace.</p></div>
      <p className="text-sm text-slate-500">StockMate · Shop management platform</p>
    </section>
    <section className="flex items-center justify-center px-6 py-12">
      <form onSubmit={handleSubmit} className="w-full max-w-md">
        <div className="mb-8 lg:hidden"><div className="mb-4 inline-flex rounded-xl bg-blue-600 p-3 text-white"><Store/></div><h1 className="text-2xl font-extrabold">StockMate</h1></div>
        <p className="text-sm font-semibold text-blue-600">WELCOME BACK</p><h2 className="mt-2 text-3xl font-extrabold">Sign in to your account</h2>
        <p className="mt-2 text-sm text-slate-500">Enter your account details to continue.</p>
        <div className="mt-8 space-y-5">
          <div><label className="mb-2 block text-sm font-semibold">Email address</label><input type="email" required className="form-input" placeholder="you@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div>
          <div><label className="mb-2 block text-sm font-semibold">Password</label><div className="relative"><input type={showPassword?"text":"password"} required className="form-input pr-12" placeholder="Enter your password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><button type="button" onClick={()=>setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Toggle password">{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={submitting} className="primary-button w-full">{submitting?"Signing in...":"Sign in"}<ArrowRight size={17}/></button>
        </div>
        <p className="mt-7 text-center text-sm text-slate-500">New shopkeeper or customer? <Link to="/register" className="font-semibold text-blue-600">Create an account</Link></p>
      </form>
    </section>
  </div>;
}
