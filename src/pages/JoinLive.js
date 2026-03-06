import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radio, Search, Loader, ArrowRight, Clock, Users } from 'lucide-react';
import api from '../services/api';

export default function JoinLive() {
  const nav = useNavigate();
  const [code,      setCode]      = useState('');
  const [sessions,  setSessions]  = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [codeErr,   setCodeErr]   = useState('');
  const [fetching,  setFetching]  = useState(true);

  // Load live sessions from enrolled courses
  useEffect(() => {
    api.get('/live-sessions?status=live&limit=20')
      .then(r => setSessions(r.data.sessions || []))
      .catch(() => {})
      .finally(() => setFetching(false));
  }, []);

  const joinByCode = async () => {
    const c = code.trim().toUpperCase();
    if (c.length < 4) { setCodeErr('Enter a valid join code'); return; }
    setLoading(true); setCodeErr('');
    try {
      const res = await api.get(`/live-sessions/join/${c}`);
      nav(`/live/${res.data.session._id}`);
    } catch(e) {
      setCodeErr(e.response?.data?.message || 'Invalid code');
    } finally { setLoading(false); }
  };

  const joinSession = (id) => nav(`/live/${id}`);

  const C = (s) => ({ padding:'12px 16px', borderRadius:12, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:14, outline:'none', ...s });

  return (
    <div style={{ minHeight:'100vh', background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ width:'100%', maxWidth:480 }}>

        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ width:64, height:64, borderRadius:'50%', background:'#450a0a', border:'2px solid #991b1b', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 12px' }}>
            <Radio size={28} color="#ef4444" />
          </div>
          <h1 style={{ color:'#fff', fontSize:24, fontWeight:800 }}>Join Live Class</h1>
          <p style={{ color:'#94a3b8', fontSize:14, marginTop:6 }}>Enter the code your teacher shared, or pick from active sessions below</p>
        </div>

        {/* Code input */}
        <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:16, padding:20, marginBottom:20 }}>
          <p style={{ color:'#94a3b8', fontSize:12, fontWeight:600, textTransform:'uppercase', letterSpacing:1, marginBottom:10 }}>Join Code</p>
          <div style={{ display:'flex', gap:8 }}>
            <input
              value={code}
              onChange={e => { setCode(e.target.value.toUpperCase()); setCodeErr(''); }}
              onKeyDown={e => e.key === 'Enter' && joinByCode()}
              placeholder="e.g. ABC123"
              maxLength={8}
              style={{ ...C(), flex:1, fontFamily:'monospace', fontSize:20, fontWeight:700, letterSpacing:4, textAlign:'center' }}
            />
            <button onClick={joinByCode} disabled={loading}
              style={{ padding:'12px 20px', borderRadius:12, background:'#ef4444', border:'none', cursor:'pointer', display:'flex', alignItems:'center', gap:8, color:'#fff', fontWeight:700, fontSize:14, opacity:loading?0.7:1 }}>
              {loading ? <Loader size={16} style={{ animation:'spin 0.8s linear infinite' }} /> : <ArrowRight size={16} />}
              Join
            </button>
          </div>
          {codeErr && <p style={{ color:'#f87171', fontSize:12, marginTop:8 }}>⚠ {codeErr}</p>}
        </div>

        {/* Live sessions list */}
        <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:16, padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:14 }}>
            <span style={{ width:8, height:8, background:'#ef4444', borderRadius:'50%', display:'inline-block', animation:'pulse 2s infinite' }} />
            <p style={{ color:'#94a3b8', fontSize:12, fontWeight:600, textTransform:'uppercase', letterSpacing:1 }}>Active Sessions</p>
          </div>

          {fetching && (
            <div style={{ textAlign:'center', padding:20, color:'#64748b', fontSize:13 }}>
              <Loader size={20} style={{ animation:'spin 0.8s linear infinite', display:'inline-block', marginBottom:6 }} /><br />Loading sessions…
            </div>
          )}

          {!fetching && sessions.length === 0 && (
            <div style={{ textAlign:'center', padding:20 }}>
              <p style={{ color:'#64748b', fontSize:13 }}>No live sessions right now.</p>
              <p style={{ color:'#475569', fontSize:12, marginTop:4 }}>Ask your teacher to share their join code.</p>
            </div>
          )}

          {sessions.map(s => (
            <div key={s._id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 14px', background:'#0f172a', border:'1px solid #1e293b', borderRadius:12, marginBottom:8, gap:12 }}>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4 }}>
                  <span style={{ width:7, height:7, background:'#ef4444', borderRadius:'50%', flexShrink:0, animation:'pulse 2s infinite' }} />
                  <p style={{ color:'#fff', fontSize:14, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.title}</p>
                </div>
                <div style={{ display:'flex', gap:12, fontSize:12, color:'#64748b' }}>
                  <span>📚 {s.courseId?.title || 'Course'}</span>
                  <span>👨‍🏫 {s.facultyId?.name || 'Faculty'}</span>
                </div>
                {s.joinCode && (
                  <div style={{ marginTop:4, display:'inline-flex', alignItems:'center', gap:4, background:'#1e293b', borderRadius:6, padding:'2px 8px' }}>
                    <span style={{ color:'#94a3b8', fontSize:11 }}>Code:</span>
                    <span style={{ color:'#a5b4fc', fontSize:12, fontWeight:700, fontFamily:'monospace', letterSpacing:2 }}>{s.joinCode}</span>
                  </div>
                )}
              </div>
              <button onClick={() => joinSession(s._id)}
                style={{ flexShrink:0, padding:'10px 18px', background:'#ef4444', border:'none', borderRadius:10, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
                <Radio size={14} /> Join
              </button>
            </div>
          ))}
        </div>

        <button onClick={() => window.history.back()} style={{ marginTop:16, width:'100%', padding:12, background:'transparent', border:'1px solid #334155', borderRadius:12, color:'#64748b', cursor:'pointer', fontSize:14 }}>
          ← Back to Dashboard
        </button>

        <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
      </div>
    </div>
  );
}
