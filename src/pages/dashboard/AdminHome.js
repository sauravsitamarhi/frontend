import React, { useEffect, useState } from 'react';
import { Users, BookOpen, ShieldCheck, Loader } from 'lucide-react';
import api from '../../services/api';

export default function AdminHome() {
  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [approving,setApproving]= useState('');

  useEffect(() => {
    api.get('/users').then(r => setUsers(r.data.users || [])).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const approve = async (id) => {
    setApproving(id);
    try {
      await api.put(`/users/${id}/approve`);
      setUsers(prev => prev.map(u => u._id===id ? {...u, isApproved:true} : u));
    } catch(e) { alert(e.response?.data?.message || 'Failed') }
    finally { setApproving(''); }
  };

  const pending = users.filter(u => !u.isApproved && u.role !== 'student');
  const counts  = { total: users.length, students: users.filter(u=>u.role==='student').length, faculty: users.filter(u=>['expert','local'].includes(u.role)).length };

  return (
    <div>
      <h1 style={{ color:'#fff', fontSize:22, fontWeight:800, marginBottom:20 }}>Admin Dashboard</h1>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:14, marginBottom:28 }}>
        {[
          { icon:Users,       label:'Total Users',    value:counts.total,    color:'#6366f1' },
          { icon:BookOpen,    label:'Students',       value:counts.students,  color:'#22c55e' },
          { icon:ShieldCheck, label:'Faculty',        value:counts.faculty,   color:'#f59e0b' },
          { icon:ShieldCheck, label:'Pending Approval', value:pending.length, color:'#ef4444' },
        ].map(({icon:Icon,label,value,color})=>(
          <div key={label} style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:14, padding:'16px 18px', display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:40, height:40, borderRadius:10, background:color+'22', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Icon size={20} color={color}/>
            </div>
            <div>
              <p style={{ color:'#64748b', fontSize:11, margin:0 }}>{label}</p>
              <p style={{ color:'#fff', fontSize:20, fontWeight:800, margin:0 }}>{value}</p>
            </div>
          </div>
        ))}
      </div>

      <h2 style={{ color:'#fff', fontSize:16, fontWeight:700, marginBottom:12 }}>Pending Faculty Approvals</h2>
      {loading && <Loader size={20} color="#6366f1" style={{ animation:'spin 0.8s linear infinite' }}/>}
      {!loading && pending.length === 0 && <p style={{ color:'#64748b', fontSize:13 }}>No pending approvals.</p>}
      {pending.map(u => (
        <div key={u._id} style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:12, padding:'12px 16px', marginBottom:8, display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ width:36, height:36, borderRadius:'50%', background:'#6366f1', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700, fontSize:14, flexShrink:0 }}>
            {u.name?.charAt(0)}
          </div>
          <div style={{ flex:1 }}>
            <p style={{ color:'#fff', fontSize:14, fontWeight:600, margin:0 }}>{u.name}</p>
            <p style={{ color:'#64748b', fontSize:12, margin:0 }}>{u.email} · {u.role} · {u.college}</p>
          </div>
          <button onClick={() => approve(u._id)} disabled={approving===u._id}
            style={{ background:'#22c55e', border:'none', borderRadius:8, padding:'7px 16px', color:'#fff', fontWeight:700, cursor:'pointer', fontSize:12, opacity:approving===u._id?0.7:1 }}>
            {approving===u._id ? '…' : 'Approve'}
          </button>
        </div>
      ))}

      <h2 style={{ color:'#fff', fontSize:16, fontWeight:700, marginBottom:12, marginTop:24 }}>All Users</h2>
      <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:14, overflow:'hidden' }}>
        <div style={{ display:'grid', gridTemplateColumns:'2fr 2fr 1fr 1fr', padding:'10px 16px', background:'#0f172a', borderBottom:'1px solid #334155' }}>
          {['Name','Email','Role','Status'].map(h=><span key={h} style={{ color:'#64748b', fontSize:11, fontWeight:600, textTransform:'uppercase' }}>{h}</span>)}
        </div>
        {users.slice(0,20).map(u=>(
          <div key={u._id} style={{ display:'grid', gridTemplateColumns:'2fr 2fr 1fr 1fr', padding:'10px 16px', borderBottom:'1px solid #1e293b' }}>
            <span style={{ color:'#fff', fontSize:13 }}>{u.name}</span>
            <span style={{ color:'#64748b', fontSize:12 }}>{u.email}</span>
            <span style={{ color:'#94a3b8', fontSize:12, textTransform:'capitalize' }}>{u.role}</span>
            <span style={{ fontSize:12, color: u.isApproved?'#22c55e':'#f59e0b', fontWeight:600 }}>{u.isApproved?'✓ Active':'⏳ Pending'}</span>
          </div>
        ))}
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
