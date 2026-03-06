import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ email:'', password:'' });
  const [err,  setErr]  = useState('');
  const [loading, setLoading] = useState(false);

  const s = (k,v) => setForm(p=>({...p,[k]:v}));

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      await login(form.email, form.password);
      nav('/dashboard');
    } catch(er) {
      setErr(er.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ width:'100%', maxWidth:400, background:'#1e293b', border:'1px solid #334155', borderRadius:20, padding:36 }}>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ fontSize:40 }}>🎓</div>
          <h1 style={{ color:'#fff', fontSize:22, fontWeight:800, marginTop:8 }}>EduClass</h1>
          <p style={{ color:'#94a3b8', fontSize:13, marginTop:4 }}>Sign in to continue</p>
        </div>

        {err && <div style={{ background:'#450a0a', border:'1px solid #991b1b', borderRadius:10, padding:'10px 14px', color:'#fca5a5', fontSize:13, marginBottom:16 }}>{err}</div>}

        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <input value={form.email} onChange={e=>s('email',e.target.value)} type="email" placeholder="Email" required
            style={{ padding:'12px 16px', borderRadius:12, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:14, outline:'none' }} />
          <input value={form.password} onChange={e=>s('password',e.target.value)} type="password" placeholder="Password" required
            style={{ padding:'12px 16px', borderRadius:12, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:14, outline:'none' }} />
          <button type="submit" disabled={loading}
            style={{ padding:14, borderRadius:12, background:'#6366f1', color:'#fff', border:'none', fontSize:15, fontWeight:700, cursor:'pointer', opacity: loading?0.7:1 }}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p style={{ color:'#64748b', fontSize:13, textAlign:'center', marginTop:20 }}>
          No account? <Link to="/register" style={{ color:'#818cf8' }}>Register</Link>
        </p>

        {/* Demo credentials */}
        <div style={{ marginTop:20, padding:12, background:'#0f172a', borderRadius:12, border:'1px solid #1e293b' }}>
          <p style={{ color:'#64748b', fontSize:11, marginBottom:6, fontWeight:600 }}>DEMO ACCOUNTS</p>
          {[
            ['admin@demo.com','Admin'],
            ['teacher@demo.com','Teacher'],
            ['student@demo.com','Student'],
          ].map(([email, label]) => (
            <div key={email} style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
              <span style={{ color:'#94a3b8', fontSize:11 }}>{label}</span>
              <button onClick={()=>setForm({email, password:'demo1234'})}
                style={{ color:'#818cf8', background:'none', border:'none', fontSize:11, cursor:'pointer' }}>{email}</button>
            </div>
          ))}
          <p style={{ color:'#475569', fontSize:10, marginTop:4 }}>Password: demo1234</p>
        </div>
      </div>
    </div>
  );
}
