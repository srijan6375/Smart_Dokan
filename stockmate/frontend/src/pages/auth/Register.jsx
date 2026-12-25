import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
  const {register} = useAuth(); const navigate = useNavigate();
  const [form,setForm] = useState({name:"",email:"",password:"",role:"CUSTOMER",shopName:""});
  const [error,setError] = useState(""); const [submitting,setSubmitting] = useState(false);
  async function handleSubmit(e) {
    e.preventDefault(); setError(""); setSubmitting(true);
    try {
      await register({name:form.name,email:form.email,password:form.password,role:form.role,...(form.role==="SHOPKEEPER"?{shopName:form.shopName}:{})});
      navigate("/login",{state:{message:"Account created. Please sign in."}});
    } catch(err) {setError(err.response?.data?.message || "Registration failed.");}
    finally {setSubmitting(false);}
  }
  return <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
    <form onSubmit={handleSubmit} className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
      <p className="text-sm font-bold text-blue-600">SMARTDOKAN</p><h1 className="mt-2 text-3xl font-extrabold">Create an account</h1>
      <p className="mt-2 text-sm text-slate-500">Register as a customer or shopkeeper.</p>
      <div className="mt-7 space-y-4">
        <input className="form-input" placeholder="Full name" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
        <input className="form-input" type="email" placeholder="Email address" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
        <select className="form-input" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="CUSTOMER">Customer</option><option value="SHOPKEEPER">Shopkeeper</option></select>
        {form.role==="SHOPKEEPER" && <input className="form-input" placeholder="Shop name" required value={form.shopName} onChange={e=>setForm({...form,shopName:e.target.value})}/>}
        <input className="form-input" type="password" minLength={8} placeholder="Password (at least 8 characters)" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="primary-button w-full" disabled={submitting}>{submitting?"Creating account...":"Create account"}</button>
      </div>
      <p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-blue-600">Sign in</Link></p>
    </form>
  </div>;
}
