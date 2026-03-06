import React, { useEffect, useState } from 'react';
import { ClipboardList, Download, Loader } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const STATUS_COLOR = { present:'#22c55e', late:'#f59e0b', absent:'#ef4444' };
const STATUS_BG    = { present:'#14532d', late:'#451a03', absent:'#450a0a' };

function exportCSV(records) {
  const rows = [['Name','Course','Session','Status','Joined','Left','Duration(min)','Attendance%']];
  records.forEach(r => rows.push([
    r.studentId?.name||'—', r.courseId?.title||'—', r.sessionId?.title||'Manual',
    r.status,
    r.joinedAt ? new Date(r.joinedAt).toLocaleString() : '—',
    r.leftAt   ? new Date(r.leftAt).toLocaleString()   : '—',
    r.durationMins||0, r.attendancePct||0,
  ]));
  const blob = new Blob([rows.map(r=>r.join(',')).join('\n')], { type:'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'attendance.csv'; a.click();
}

export default function AttendancePage() {
  const { user } = useAuth();
  const [records,  setRecords]  = useState([]);
  const [summary,  setSummary]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const isTeacher = ['expert','admin','local'].includes(user?.role);

  useEffect(() => {
    if (!user) return;
    if (isTeacher) {
      api.get('/attendance?limit=100').then(r => setRecords(r.data.attendance||[])).catch(()=>{}).finally(()=>setLoading(false));
    } else {
      api.get(`/attendance/student/${user._id}/summary`)
        .then(r => { setSummary(r.data.summary); setRecords(r.data.records||[]); })
        .catch(()=>{}).finally(()=>setLoading(false));
    }
  }, [user, isTeacher]);

  if (loading) return <div style={{ textAlign:'center', padding:60 }}><Loader size={24} color="#6366f1" style={{ animation:'spin .8s linear infinite' }}/><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>;

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20, flexWrap:'wrap', gap:12 }}>
        <h1 style={{ color:'#fff', fontSize:20, fontWeight:800, margin:0 }}>Attendance</h1>
        {records.length > 0 && (
          <button onClick={() => exportCSV(records)}
            style={{ display:'flex', alignItems:'center', gap:6, background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'8px 14px', color:'#94a3b8', cursor:'pointer', fontSize:13 }}>
            <Download size={14}/> Export CSV
          </button>
        )}
      </div>

      {/* Student summary cards */}
      {!isTeacher && summary && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:12, marginBottom:24 }}>
          {[
            { label:'Total Classes',    value:summary.total,            color:'#94a3b8' },
            { label:'Present',          value:summary.present,          color:'#22c55e' },
            { label:'Late',             value:summary.late,             color:'#f59e0b' },
            { label:'Absent',           value:summary.absent,           color:'#ef4444' },
            { label:'Attendance %',     value:`${summary.attendancePct}%`, color:'#6366f1' },
            { label:'Total Time (min)', value:summary.totalMins,        color:'#22d3ee' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:12, padding:'14px 16px', textAlign:'center' }}>
              <p style={{ color, fontSize:20, fontWeight:800, margin:0 }}>{value}</p>
              <p style={{ color:'#64748b', fontSize:11, margin:'4px 0 0' }}>{label}</p>
            </div>
          ))}
        </div>
      )}

      {records.length === 0 && <p style={{ color:'#64748b', fontSize:13, textAlign:'center', marginTop:40 }}>No attendance records found.</p>}

      {/* Records table */}
      {records.length > 0 && (
        <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:14, overflow:'hidden' }}>
          <div style={{ display:'grid', gridTemplateColumns:'2fr 2fr 1.5fr 1fr 1fr', padding:'10px 16px', background:'#0f172a', borderBottom:'1px solid #334155' }}>
            {(isTeacher ? ['Student','Session','Course','Status','Duration'] : ['Session','Course','Status','Joined','Duration']).map(h=>(
              <span key={h} style={{ color:'#64748b', fontSize:11, fontWeight:600, textTransform:'uppercase' }}>{h}</span>
            ))}
          </div>
          {records.map((r,i) => (
            <div key={r._id||i} style={{ display:'grid', gridTemplateColumns:'2fr 2fr 1.5fr 1fr 1fr', padding:'11px 16px', borderBottom:'1px solid #1e293b', alignItems:'center' }}>
              {isTeacher && <span style={{ color:'#e2e8f0', fontSize:13 }}>{r.studentId?.name||'—'}</span>}
              <span style={{ color:'#e2e8f0', fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.sessionId?.title||'Manual'}</span>
              <span style={{ color:'#94a3b8', fontSize:12 }}>{r.courseId?.title||'—'}</span>
              <span style={{ display:'inline-flex', alignItems:'center', width:'fit-content' }}>
                <span style={{ padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700,
                  background:STATUS_BG[r.status]||'#1e293b', color:STATUS_COLOR[r.status]||'#94a3b8',
                  border:`1px solid ${STATUS_COLOR[r.status]||'#334155'}40` }}>
                  {r.status}
                </span>
              </span>
              <span style={{ color:'#64748b', fontSize:12 }}>{r.durationMins > 0 ? `${r.durationMins}m` : '—'}</span>
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
