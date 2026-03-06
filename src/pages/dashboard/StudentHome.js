import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Radio, ClipboardList, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

function Card({ icon: Icon, label, value, color }) {
  return (
    <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:14, padding:'18px 20px', display:'flex', alignItems:'center', gap:14 }}>
      <div style={{ width:44, height:44, borderRadius:12, background:color+'22', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <p style={{ color:'#64748b', fontSize:12, margin:0 }}>{label}</p>
        <p style={{ color:'#fff', fontSize:22, fontWeight:800, margin:0 }}>{value}</p>
      </div>
    </div>
  );
}

export default function StudentHome() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [liveSessions, setLive] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/courses/enrollments/my'),
      api.get('/live-sessions?status=live&limit=10'),
    ]).then(([e, l]) => {
      setEnrollments(e.data.enrollments || []);
      setLive(l.data.sessions || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 style={{ color:'#fff', fontSize:22, fontWeight:800, marginBottom:4 }}>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
      <p style={{ color:'#64748b', fontSize:14, marginBottom:24 }}>{new Date().toLocaleDateString('en-IN',{ weekday:'long', day:'numeric', month:'long' })}</p>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:14, marginBottom:28 }}>
        <Card icon={BookOpen}       label="Enrolled Courses" value={enrollments.length}  color="#6366f1" />
        <Card icon={Radio}          label="Live Now"         value={liveSessions.length} color="#ef4444" />
        <Card icon={ClipboardList}  label="My Attendance"    value="—"                   color="#22c55e" />
        <Card icon={TrendingUp}     label="Progress"         value="—"                   color="#f59e0b" />
      </div>

      {/* Live sessions banner */}
      {liveSessions.length > 0 && (
        <div style={{ marginBottom:24 }}>
          <h2 style={{ color:'#fff', fontSize:16, fontWeight:700, marginBottom:12, display:'flex', alignItems:'center', gap:8 }}>
            <span style={{ width:10, height:10, background:'#ef4444', borderRadius:'50%', display:'inline-block', animation:'pulse 2s infinite' }}/>
            Classes Live Right Now
          </h2>
          {liveSessions.map(s => (
            <div key={s._id} style={{ background:'#1e293b', border:'2px solid #ef444440', borderRadius:14, padding:'14px 18px', marginBottom:10, display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
              <div>
                <p style={{ color:'#fff', fontSize:15, fontWeight:700, margin:0 }}>{s.title}</p>
                <p style={{ color:'#64748b', fontSize:12, margin:'3px 0 0' }}>📚 {s.courseId?.title} · 👨‍🏫 {s.facultyId?.name}</p>
              </div>
              <button onClick={() => nav('/join')}
                style={{ background:'#ef4444', border:'none', borderRadius:10, padding:'10px 20px', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', flexShrink:0 }}>
                🔴 Join Now
              </button>
            </div>
          ))}
        </div>
      )}

      {/* My courses */}
      <h2 style={{ color:'#fff', fontSize:16, fontWeight:700, marginBottom:12 }}>My Courses</h2>
      {loading && <p style={{ color:'#64748b', fontSize:13 }}>Loading…</p>}
      {!loading && enrollments.length === 0 && (
        <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:14, padding:24, textAlign:'center' }}>
          <p style={{ color:'#64748b', fontSize:14 }}>No courses enrolled yet.</p>
          <button onClick={() => nav('courses')} style={{ marginTop:10, background:'#6366f1', border:'none', borderRadius:10, padding:'10px 20px', color:'#fff', fontWeight:600, cursor:'pointer', fontSize:13 }}>Browse Courses</button>
        </div>
      )}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:14 }}>
        {enrollments.map(e => (
          <div key={e._id} style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:14, padding:16 }}>
            <div style={{ width:36, height:36, borderRadius:10, background:'#6366f120', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:10 }}>
              <BookOpen size={18} color="#6366f1"/>
            </div>
            <p style={{ color:'#fff', fontSize:14, fontWeight:700, margin:'0 0 4px' }}>{e.courseId?.title || 'Course'}</p>
            <p style={{ color:'#64748b', fontSize:12, margin:0 }}>👨‍🏫 {e.courseId?.facultyId?.name || '—'}</p>
            <div style={{ marginTop:12, height:4, background:'#334155', borderRadius:99, overflow:'hidden' }}>
              <div style={{ width:`${Math.min(100,(e.completedMaterials?.length||0) / Math.max(1, e.courseId?.materials?.length||1) *100)}%`, height:'100%', background:'#6366f1', borderRadius:99 }}/>
            </div>
          </div>
        ))}
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  );
}
