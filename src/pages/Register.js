import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'student', college:'' });
  const [err,  setErr]  = useState('');
  const [loading, setLoading] = useState(false);
  const s = (k,v) => setForm(p=>({...p,[k]:v}));

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      await register(form);
      nav('/dashboard');
    } catch(er) {
      setErr(er.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const inp = (style={}) => ({ padding:'12px 16px', borderRadius:12, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:14, outline:'none', width:'100%', ...style });

  return (
    <div style={{ minHeight:'100vh', background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ width:'100%', maxWidth:420, background:'#1e293b', border:'1px solid #334155', borderRadius:20, padding:36 }}>
        <div style={{ textAlign:'center', marginBottom:24 }}>
          <div style={{ fontSize:40 }}>🎓</div>
          <h1 style={{ color:'#fff', fontSize:22, fontWeight:800, marginTop:8 }}>Create Account</h1>
        </div>

        {err && <div style={{ background:'#450a0a', border:'1px solid #991b1b', borderRadius:10, padding:'10px 14px', color:'#fca5a5', fontSize:13, marginBottom:14 }}>{err}</div>}

        {form.role !== 'student' && (
          <div style={{ background:'#1c1917', border:'1px solid #92400e', borderRadius:10, padding:'10px 14px', color:'#fcd34d', fontSize:12, marginBottom:14 }}>
            ⏳ Faculty accounts require admin approval before you can log in.
          </div>
        )}

        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <input value={form.name}     onChange={e=>s('name',e.target.value)}     placeholder="Full Name"    required style={inp()} />
          <input value={form.email}    onChange={e=>s('email',e.target.value)}    type="email" placeholder="Email" required style={inp()} />
          <input value={form.password} onChange={e=>s('password',e.target.value)} type="password" placeholder="Password (min 6)" required minLength={6} style={inp()} />
          <input value={form.college}  onChange={e=>s('college',e.target.value)}  placeholder="College / Institution" style={inp()} />

          {/* Role selector */}
          <div style={{ display:'flex', gap:8 }}>
            {[['student','🎓 Student'],['expert','👨‍🏫 Expert Faculty'],['local','🏫 Local Faculty']].map(([r,l]) => (
              <button key={r} type="button" onClick={()=>s('role',r)}
                style={{ flex:1, padding:'10px 4px', borderRadius:10, border:`2px solid ${form.role===r?'#6366f1':'#334155'}`, background:form.role===r?'#6366f1':'transparent', color:'#fff', cursor:'pointer', fontSize:11, fontWeight:600, lineHeight:1.4 }}>
                {l}
              </button>
            ))}
          </div>

          <button type="submit" disabled={loading}
            style={{ padding:14, borderRadius:12, background:'#6366f1', color:'#fff', border:'none', fontSize:15, fontWeight:700, cursor:'pointer', opacity:loading?0.7:1, marginTop:4 }}>
            {loading ? 'Creating…' : 'Create Account'}
          </button>
        </form>

        <p style={{ color:'#64748b', fontSize:13, textAlign:'center', marginTop:18 }}>
          Already have an account? <Link to="/login" style={{ color:'#818cf8' }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}
