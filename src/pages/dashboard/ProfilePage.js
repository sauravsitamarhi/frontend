import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Check } from 'lucide-react';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form,    setForm]    = useState({ name: user?.name||'', college: user?.college||'' });
  const [saving,  setSaving]  = useState(false);
  const [saved,   setSaved]   = useState(false);
  const [err,     setErr]     = useState('');

  const save = async () => {
    setSaving(true); setErr('');
    try {
      const res = await api.put('/users/profile', form);
      setUser(res.data.user);
      setSaved(true); setTimeout(()=>setSaved(false), 2500);
    } catch(e) { setErr(e.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const inp = { padding:'11px 14px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:14, outline:'none', width:'100%' };

  return (
    <div style={{ maxWidth:480 }}>
      <h1 style={{ color:'#fff', fontSize:20, fontWeight:800, marginBottom:24 }}>My Profile</h1>

      <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:16, padding:24 }}>
        {/* Avatar */}
        <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:24 }}>
          <div style={{ width:60, height:60, borderRadius:'50%', background:'#6366f1', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, fontWeight:800, color:'#fff' }}>
            {user?.name?.charAt(0)}
          </div>
          <div>
            <p style={{ color:'#fff', fontSize:16, fontWeight:700, margin:0 }}>{user?.name}</p>
            <p style={{ color:'#64748b', fontSize:13, margin:'3px 0 0', textTransform:'capitalize' }}>{user?.role}</p>
            <p style={{ color: user?.isApproved?'#22c55e':'#f59e0b', fontSize:12, margin:'2px 0 0', fontWeight:600 }}>
              {user?.isApproved ? '✓ Approved' : '⏳ Pending Approval'}
            </p>
          </div>
        </div>

        {err && <p style={{ color:'#f87171', fontSize:12, marginBottom:12 }}>⚠ {err}</p>}

        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div>
            <label style={{ color:'#94a3b8', fontSize:12, fontWeight:600, display:'block', marginBottom:5 }}>Full Name</label>
            <input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} style={inp}/>
          </div>
          <div>
            <label style={{ color:'#94a3b8', fontSize:12, fontWeight:600, display:'block', marginBottom:5 }}>Email (read-only)</label>
            <input value={user?.email||''} readOnly style={{ ...inp, opacity:0.5, cursor:'default' }}/>
          </div>
          <div>
            <label style={{ color:'#94a3b8', fontSize:12, fontWeight:600, display:'block', marginBottom:5 }}>College / Institution</label>
            <input value={form.college} onChange={e=>setForm(p=>({...p,college:e.target.value}))} placeholder="Your college name" style={inp}/>
          </div>
          <button onClick={save} disabled={saving}
            style={{ padding:12, background: saved?'#16a34a':'#6366f1', border:'none', borderRadius:10, color:'#fff', fontWeight:700, cursor:'pointer', fontSize:14, display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'background .3s', opacity:saving?0.7:1 }}>
            {saved ? <><Check size={16}/> Saved!</> : saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
