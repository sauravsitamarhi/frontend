import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Radio, Users, Plus, Copy, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function TeacherHome() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [courses,   setCourses]   = useState([]);
  const [sessions,  setSessions]  = useState([]);
  const [showCreate,setShowCreate]= useState(false);
  const [form,      setForm]      = useState({ title:'', courseId:'', scheduledAt:'' });
  const [creating,  setCreating]  = useState(false);
  const [copied,    setCopied]    = useState('');
  const [err,       setErr]       = useState('');

  useEffect(() => {
    api.get('/courses').then(r => setCourses(r.data.courses || [])).catch(()=>{});
    api.get('/live-sessions?limit=10').then(r => setSessions(r.data.sessions || [])).catch(()=>{});
  }, []);

  const createSession = async () => {
    if (!form.title || !form.courseId) { setErr('Title and course required'); return; }
    setCreating(true); setErr('');
    try {
      const res = await api.post('/live-sessions', form);
      const sess = res.data.session;
      // Auto-start it
      await api.put(`/live-sessions/${sess._id}/start`);
      setSessions(prev => [{ ...sess, status:'live' }, ...prev]);
      setShowCreate(false);
      setForm({ title:'', courseId:'', scheduledAt:'' });
      nav(`/live/${sess._id}`);
    } catch(e) { setErr(e.response?.data?.message || 'Failed to create'); }
    finally { setCreating(false); }
  };

  const copyCode = (code, id) => {
    navigator.clipboard.writeText(code);
    setCopied(id); setTimeout(() => setCopied(''), 2000);
  };

  const inp = { padding:'10px 14px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:13, outline:'none', width:'100%' };

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24, flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ color:'#fff', fontSize:22, fontWeight:800, margin:0 }}>Hello, {user?.name?.split(' ')[0]} 👋</h1>
          <p style={{ color:'#64748b', fontSize:14, margin:'4px 0 0' }}>Manage your classes and students</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          style={{ display:'flex', alignItems:'center', gap:8, background:'#ef4444', border:'none', borderRadius:12, padding:'12px 20px', color:'#fff', fontWeight:700, fontSize:14, cursor:'pointer' }}>
          <Radio size={16}/> Start Live Class
        </button>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:14, marginBottom:28 }}>
        {[
          { icon:BookOpen, label:'My Courses',    value:courses.length, color:'#6366f1' },
          { icon:Radio,    label:'Live Sessions',  value:sessions.filter(s=>s.status==='live').length, color:'#ef4444' },
          { icon:Users,    label:'Total Students', value: courses.reduce((s,c)=>s+(c.enrolledStudents?.length||0),0), color:'#22c55e' },
        ].map(({ icon:Icon, label, value, color }) => (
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

      {/* Recent sessions */}
      <h2 style={{ color:'#fff', fontSize:16, fontWeight:700, marginBottom:12 }}>Recent Live Sessions</h2>
      {sessions.length === 0 && <p style={{ color:'#64748b', fontSize:13 }}>No sessions yet. Click "Start Live Class" above.</p>}
      {sessions.map(s => (
        <div key={s._id} style={{ background:'#1e293b', border:`1px solid ${s.status==='live'?'#ef444460':'#334155'}`, borderRadius:14, padding:'14px 18px', marginBottom:10, display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              {s.status === 'live' && <span style={{ width:8, height:8, background:'#ef4444', borderRadius:'50%', animation:'pulse 2s infinite', flexShrink:0 }}/>}
              <p style={{ color:'#fff', fontSize:14, fontWeight:700, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.title}</p>
              <span style={{ fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:20,
                background: s.status==='live'?'#450a0a':s.status==='ended'?'#1e293b':'#1c1917',
                color: s.status==='live'?'#f87171':s.status==='ended'?'#64748b':'#fbbf24',
                border:`1px solid ${s.status==='live'?'#991b1b':s.status==='ended'?'#334155':'#78350f'}`,
                flexShrink:0 }}>
                {s.status}
              </span>
            </div>
            <p style={{ color:'#64748b', fontSize:12, margin:'3px 0 0' }}>📚 {s.courseId?.title || 'Course'}</p>
          </div>
          <div style={{ display:'flex', gap:8, flexShrink:0 }}>
            {s.joinCode && (
              <button onClick={() => copyCode(s.joinCode, s._id)}
                style={{ display:'flex', alignItems:'center', gap:5, background:'#1e293b', border:'1px solid #334155', borderRadius:8, padding:'7px 12px', color:'#a5b4fc', cursor:'pointer', fontSize:12, fontWeight:700 }}>
                {copied===s._id ? <Check size={13}/> : <Copy size={13}/>}
                {s.joinCode}
              </button>
            )}
            {s.status === 'live' && (
              <button onClick={() => nav(`/live/${s._id}`)}
                style={{ background:'#ef4444', border:'none', borderRadius:8, padding:'7px 14px', color:'#fff', fontWeight:700, cursor:'pointer', fontSize:12 }}>
                Rejoin
              </button>
            )}
          </div>
        </div>
      ))}

      {/* Create session modal */}
      {showCreate && (
        <div style={{ position:'fixed', inset:0, background:'#000000aa', display:'flex', alignItems:'center', justifyContent:'center', zIndex:50, padding:16 }}>
          <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:20, padding:28, width:'100%', maxWidth:420 }}>
            <h3 style={{ color:'#fff', fontSize:18, fontWeight:800, margin:'0 0 20px' }}>🔴 Start Live Class</h3>
            {err && <p style={{ color:'#f87171', fontSize:12, marginBottom:12 }}>⚠ {err}</p>}
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              <input value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} placeholder="Session title (e.g. Python Lecture 3)" style={inp}/>
              <select value={form.courseId} onChange={e=>setForm(p=>({...p,courseId:e.target.value}))} style={{ ...inp }}>
                <option value="">Select course…</option>
                {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
              </select>
              {courses.length === 0 && <p style={{ color:'#f59e0b', fontSize:12 }}>⚠ No courses yet. Go to Courses tab to create one first.</p>}
              <div style={{ display:'flex', gap:10, marginTop:4 }}>
                <button onClick={() => { setShowCreate(false); setErr(''); }} style={{ flex:1, padding:12, background:'transparent', border:'1px solid #334155', borderRadius:10, color:'#94a3b8', cursor:'pointer', fontSize:13 }}>Cancel</button>
                <button onClick={createSession} disabled={creating} style={{ flex:1, padding:12, background:'#ef4444', border:'none', borderRadius:10, color:'#fff', fontWeight:700, cursor:'pointer', fontSize:13, opacity:creating?0.7:1 }}>
                  {creating ? 'Starting…' : '🔴 Go Live'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  );
}
