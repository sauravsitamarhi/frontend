import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Search, Loader, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses,    setCourses]    = useState([]);
  const [enrolled,   setEnrolled]   = useState({});
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [enrolling,  setEnrolling]  = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form,       setForm]       = useState({ title:'', description:'', subject:'', price:'0' });
  const [creating,   setCreating]   = useState(false);
  const [err,        setErr]        = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get(`/courses?search=${search}&limit=30`),
      user.role === 'student' ? api.get('/courses/enrollments/my') : Promise.resolve({ data:{ enrollments:[] } }),
    ]).then(([c, e]) => {
      setCourses(c.data.courses || []);
      const map = {};
      (e.data.enrollments || []).forEach(en => { map[en.courseId?._id || en.courseId] = true; });
      setEnrolled(map);
    }).catch(()=>{}).finally(()=>setLoading(false));
  };

  useEffect(() => { load(); }, [search]);

  const enroll = async (courseId) => {
    setEnrolling(courseId);
    try {
      await api.post('/courses/enrollments/free', { courseId });
      setEnrolled(prev => ({...prev, [courseId]: true}));
    } catch(e) { alert(e.response?.data?.message || 'Enroll failed'); }
    finally { setEnrolling(''); }
  };

  const createCourse = async () => {
    if (!form.title.trim()) { setErr('Title required'); return; }
    setCreating(true); setErr('');
    try {
      const res = await api.post('/courses', { ...form, price: Number(form.price)||0 });
      setCourses(prev => [res.data.course, ...prev]);
      setShowCreate(false); setForm({ title:'', description:'', subject:'', price:'0' });
    } catch(e) { setErr(e.response?.data?.message || 'Failed'); }
    finally { setCreating(false); }
  };

  const isTeacher = ['expert','admin'].includes(user?.role);
  const inp = { padding:'10px 14px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:13, outline:'none', width:'100%' };

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20, gap:12, flexWrap:'wrap' }}>
        <h1 style={{ color:'#fff', fontSize:20, fontWeight:800, margin:0 }}>Courses</h1>
        <div style={{ display:'flex', gap:10 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'8px 14px' }}>
            <Search size={15} color="#64748b"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search courses…"
              style={{ background:'none', border:'none', outline:'none', color:'#fff', fontSize:13, width:160 }}/>
          </div>
          {isTeacher && (
            <button onClick={() => setShowCreate(true)}
              style={{ display:'flex', alignItems:'center', gap:6, background:'#6366f1', border:'none', borderRadius:10, padding:'8px 16px', color:'#fff', fontWeight:600, cursor:'pointer', fontSize:13 }}>
              <Plus size={15}/> New Course
            </button>
          )}
        </div>
      </div>

      {loading && <div style={{ textAlign:'center', padding:40 }}><Loader size={24} color="#6366f1" style={{ animation:'spin .8s linear infinite' }}/></div>}

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(250px,1fr))', gap:16 }}>
        {courses.map(c => {
          const isEnrolled = enrolled[c._id];
          return (
            <div key={c._id} style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:14, padding:18, display:'flex', flexDirection:'column', gap:10 }}>
              <div style={{ width:40, height:40, borderRadius:10, background:'#6366f120', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <BookOpen size={20} color="#6366f1"/>
              </div>
              <div>
                <p style={{ color:'#fff', fontSize:14, fontWeight:700, margin:'0 0 4px' }}>{c.title}</p>
                {c.subject && <p style={{ color:'#64748b', fontSize:12, margin:'0 0 4px' }}>{c.subject}</p>}
                <p style={{ color:'#64748b', fontSize:12, margin:0 }}>👨‍🏫 {c.facultyId?.name || '—'} · 📖 {c.materials?.length||0} materials</p>
              </div>
              {c.price > 0
                ? <span style={{ color:'#22c55e', fontSize:13, fontWeight:700 }}>₹{c.price}</span>
                : <span style={{ color:'#64748b', fontSize:12 }}>Free</span>
              }
              {user.role === 'student' && (
                isEnrolled
                  ? <span style={{ display:'flex', alignItems:'center', gap:5, color:'#22c55e', fontSize:12, fontWeight:600 }}><Check size={13}/> Enrolled</span>
                  : <button onClick={() => enroll(c._id)} disabled={!!enrolling}
                      style={{ padding:'8px', background:'#6366f1', border:'none', borderRadius:8, color:'#fff', fontWeight:600, cursor:'pointer', fontSize:12, opacity:enrolling===c._id?0.7:1 }}>
                      {enrolling===c._id ? 'Enrolling…' : 'Enroll Free'}
                    </button>
              )}
            </div>
          );
        })}
      </div>

      {!loading && courses.length === 0 && (
        <div style={{ textAlign:'center', padding:40, color:'#64748b' }}>
          <BookOpen size={36} style={{ opacity:.3, marginBottom:8 }}/><br/>
          No courses found.
        </div>
      )}

      {/* Create course modal */}
      {showCreate && (
        <div style={{ position:'fixed', inset:0, background:'#000a', display:'flex', alignItems:'center', justifyContent:'center', zIndex:50, padding:16 }}>
          <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:20, padding:28, width:'100%', maxWidth:420 }}>
            <h3 style={{ color:'#fff', fontSize:17, fontWeight:800, margin:'0 0 18px' }}>Create New Course</h3>
            {err && <p style={{ color:'#f87171', fontSize:12, marginBottom:10 }}>⚠ {err}</p>}
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              <input value={form.title}       onChange={e=>setForm(p=>({...p,title:e.target.value}))}       placeholder="Course title *"   style={inp}/>
              <input value={form.subject}     onChange={e=>setForm(p=>({...p,subject:e.target.value}))}     placeholder="Subject"          style={inp}/>
              <textarea value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="Description"
                rows={3} style={{ ...inp, resize:'vertical' }}/>
              <input value={form.price}       onChange={e=>setForm(p=>({...p,price:e.target.value}))}       placeholder="Price (0 = free)" type="number" min="0" style={inp}/>
              <div style={{ display:'flex', gap:10, marginTop:4 }}>
                <button onClick={()=>{setShowCreate(false);setErr('');}} style={{ flex:1, padding:11, background:'transparent', border:'1px solid #334155', borderRadius:10, color:'#94a3b8', cursor:'pointer', fontSize:13 }}>Cancel</button>
                <button onClick={createCourse} disabled={creating} style={{ flex:1, padding:11, background:'#6366f1', border:'none', borderRadius:10, color:'#fff', fontWeight:700, cursor:'pointer', fontSize:13, opacity:creating?0.7:1 }}>
                  {creating ? 'Creating…' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
