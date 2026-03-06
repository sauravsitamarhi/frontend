import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Send, Hand, BarChart2, MessageCircle, HelpCircle, Users,
  Mic, MicOff, Video, VideoOff, Phone, Plus, X, Copy,
  Check, Radio, Clock, ClipboardList, Loader
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { connectSocket } from '../services/socket';
import api from '../services/api';

// ── tiny helpers ──────────────────────────────────────────────
const fmt = (s) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
const fmtMs = (ms) => {
  const s = Math.max(0, Math.floor(ms/1000));
  return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
};

const S_COLOR = { present:'#22c55e', late:'#f59e0b', absent:'#ef4444' };

// ── Avatar ────────────────────────────────────────────────────
function Av({ name, size=36, color='#6366f1' }) {
  return (
    <div style={{ width:size, height:size, borderRadius:'50%', background:color, flexShrink:0,
      display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, color:'#fff', fontSize:size*0.38 }}>
      {name?.charAt(0)?.toUpperCase()}
    </div>
  );
}

// ── Poll option bar ───────────────────────────────────────────
function PollOpt({ opt, total, voted, onClick }) {
  const pct = total > 0 ? Math.round((opt.votes/total)*100) : 0;
  return (
    <button onClick={onClick} disabled={voted}
      style={{ width:'100%', position:'relative', overflow:'hidden', borderRadius:10, border:`1px solid ${voted?'#6366f1':'#334155'}`,
        background:'transparent', cursor:voted?'default':'pointer', textAlign:'left', padding:0, marginBottom:6 }}>
      <div style={{ position:'absolute', inset:'0 auto 0 0', width:`${pct}%`, background:'#6366f130', transition:'width .4s' }}/>
      <div style={{ position:'relative', display:'flex', justifyContent:'space-between', padding:'8px 12px' }}>
        <span style={{ color:'#e2e8f0', fontSize:13 }}>{opt.text}</span>
        <span style={{ color:'#64748b', fontSize:12 }}>{pct}%</span>
      </div>
    </button>
  );
}

// ── Main LiveRoom component ───────────────────────────────────
export default function LiveRoom() {
  const { id: sessionId } = useParams();
  const { user }  = useAuth();
  const navigate  = useNavigate();

  const [session,  setSession]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [socket,   setSocket]   = useState(null);
  const [tab,      setTab]      = useState('chat');
  const [messages, setMessages] = useState([]);
  const [questions,setQuestions]= useState([]);
  const [polls,    setPolls]    = useState([]);
  const [people,   setPeople]   = useState([]);
  const [liveAtt,  setLiveAtt]  = useState([]);   // real-time attendance

  const [chatInput,    setChatInput]    = useState('');
  const [qaInput,      setQaInput]      = useState('');
  const [handRaised,   setHandRaised]   = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [showPollForm, setShowPollForm] = useState(false);
  const [pollQ,        setPollQ]        = useState('');
  const [pollOpts,     setPollOpts]     = useState(['','']);
  const [micOn,        setMicOn]        = useState(false);
  const [camOn,        setCamOn]        = useState(false);
  const [copied,       setCopied]       = useState(false);
  const [elapsed,      setElapsed]      = useState(0);
  const [alert,        setAlert]        = useState('');  // teacher alert to student
  const [attAlert,     setAttAlert]     = useState('');  // attention alert

  const chatEnd   = useRef(null);
  const isFaculty = ['expert','admin','local'].includes(user?.role);
  const roomId    = sessionId;

  // ── Load session info ─────────────────────────────────────
  useEffect(() => {
    if (!sessionId) { setLoading(false); return; }
    api.get(`/live-sessions?limit=50`).then(r => {
      const s = (r.data.sessions||[]).find(x => x._id === sessionId);
      setSession(s || null);
    }).catch(()=>{}).finally(()=>setLoading(false));
  }, [sessionId]);

  // ── Timer ─────────────────────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => setElapsed(e=>e+1), 1000);
    return () => clearInterval(t);
  }, []);

  // ── Live attendance duration ticker ──────────────────────
  useEffect(() => {
    const t = setInterval(() => {
      setLiveAtt(prev => prev.map(e => ({
        ...e,
        durationMs: e.joinedAt ? Date.now() - new Date(e.joinedAt).getTime() : e.durationMs||0,
      })));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // ── Connect socket ────────────────────────────────────────
  useEffect(() => {
    if (!user || !sessionId) return;
    const s = connectSocket();
    setSocket(s);

    s.emit('join-room', {
      roomId: sessionId,
      user:   { id:user._id, name:user.name, role:user.role, mongoId:user._id },
      meta:   { sessionId, courseId: session?.courseId?._id || session?.courseId },
    });

    s.on('room-state', ({ chat, polls:p, users, attendanceSnapshot }) => {
      setMessages(chat||[]);
      setPolls(p||[]);
      setPeople(users||[]);
      if (attendanceSnapshot) setLiveAtt(attendanceSnapshot);
    });
    s.on('new-message',          msg  => setMessages(prev=>[...prev, msg]));
    s.on('user-joined',          ({users}) => setPeople(users));
    s.on('user-left',            ({users}) => setPeople(users));
    s.on('attendance-update',    snap => setLiveAtt(snap));
    s.on('new-question',         qa   => setQuestions(prev=>[...prev, qa]));
    s.on('new-poll',             poll => setPolls(prev=>[...prev, poll]));
    s.on('poll-updated',         u    => setPolls(prev=>prev.map(p=>p.id===u.id?u:p)));
    s.on('hand-raised',          ({user:u}) => setMessages(prev=>[...prev,{id:Date.now(),system:true,text:`✋ ${u.name} ne haath uthaya!`}]));
    s.on('faculty-announcement', ({message:m}) => { setAlert(m); setTimeout(()=>setAlert(''),6000); setMessages(prev=>[...prev,{id:Date.now(),system:true,text:`📢 ${m}`}]); });
    s.on('question-answered',    ({id,answer}) => setQuestions(prev=>prev.map(q=>q.id===id?{...q,answered:true,answer}:q)));
    s.on('attention-alert',      ({message:m}) => { setAttAlert(m); setTimeout(()=>setAttAlert(''),7000); });
    s.on('session-ended',        () => { alert('Class has ended.'); navigate('/dashboard'); });

    if (isFaculty) s.emit('get-attendance', { roomId:sessionId });

    return () => {
      s.emit('leave-room', { roomId:sessionId, user:{ id:user._id, name:user.name, role:user.role } });
      s.off('room-state'); s.off('new-message'); s.off('user-joined'); s.off('user-left');
      s.off('attendance-update'); s.off('new-question'); s.off('new-poll'); s.off('poll-updated');
      s.off('hand-raised'); s.off('faculty-announcement'); s.off('question-answered');
      s.off('attention-alert'); s.off('session-ended');
    };
  }, [user, sessionId, session, isFaculty, navigate]);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior:'smooth' }); }, [messages]);

  // ── Actions ───────────────────────────────────────────────
  const sendChat  = () => { if(!chatInput.trim()||!socket) return; socket.emit('chat-message',{roomId,message:chatInput.trim(),user:{id:user._id,name:user.name,role:user.role}}); setChatInput(''); };
  const sendQA    = () => { if(!qaInput.trim()||!socket) return; socket.emit('ask-question',{roomId,question:qaInput.trim(),user:{id:user._id,name:user.name}}); setQaInput(''); };
  const raiseHand = () => { socket?.emit('raise-hand',{roomId,user:{id:user._id,name:user.name,role:user.role}}); setHandRaised(true); setTimeout(()=>setHandRaised(false),3000); };
  const broadcast = () => { if(!broadcastMsg.trim()) return; socket?.emit('faculty-broadcast',{roomId,message:broadcastMsg}); setBroadcastMsg(''); };
  const submitPoll= () => {
    const opts = pollOpts.filter(o=>o.trim());
    if(!pollQ.trim()||opts.length<2) return;
    socket?.emit('create-poll',{roomId,question:pollQ,options:opts});
    setPollQ(''); setPollOpts(['','']); setShowPollForm(false);
  };
  const votePoll  = (pollId,idx) => socket?.emit('vote-poll',{roomId,pollId,optionIndex:idx,userId:user._id});
  const answerQ   = (q) => { const a=prompt(`"${q.question}"\n\nAnswer:`); if(!a) return; socket?.emit('answer-question',{roomId,id:q.id,answer:a}); setQuestions(prev=>prev.map(x=>x.id===q.id?{...x,answered:true,answer:a}:x)); };
  const sendAlert = (uid, uname) => { const m=prompt(`Alert for ${uname}:`,`${uname}, please pay attention! 🙏`); if(!m) return; socket?.emit('teacher-alert',{roomId,targetUserId:uid,message:m}); };
  const copyCode  = () => {
    const code = session?.joinCode || sessionId.slice(-6).toUpperCase();
    navigator.clipboard.writeText(code);
    setCopied(true); setTimeout(()=>setCopied(false),2000);
  };
  const endSession = async () => {
    if (!window.confirm('End this session? Attendance will be saved.')) return;
    socket?.emit('end-session',{roomId});
    try { await api.put(`/live-sessions/${sessionId}/end`); } catch(e){}
    navigate('/dashboard');
  };

  // ── Tabs ──────────────────────────────────────────────────
  const pendingQs = questions.filter(q=>!q.answered).length;
  const TABS = [
    { k:'chat',       Icon:MessageCircle, label:'Chat',       badge:0 },
    { k:'qa',         Icon:HelpCircle,    label:'Q&A',        badge:pendingQs },
    { k:'polls',      Icon:BarChart2,     label:'Polls',      badge:0 },
    ...(isFaculty ? [{ k:'attendance', Icon:ClipboardList, label:'Attend.', badge:liveAtt.length }] : []),
    { k:'people',     Icon:Users,         label:'People',     badge:people.length },
  ];

  // ── Loading ───────────────────────────────────────────────
  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <Loader size={32} color="#6366f1" style={{ animation:'spin .8s linear infinite' }}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // ── Render ────────────────────────────────────────────────
  return (
    <div style={{ height:'100vh', background:'#0f172a', display:'flex', flexDirection:'column', fontFamily:'Inter,sans-serif' }}>

      {/* Top bar */}
      <div style={{ height:50, flexShrink:0, background:'#1e293b', borderBottom:'1px solid #334155', display:'flex', alignItems:'center', padding:'0 14px', gap:10 }}>
        {/* Live badge */}
        <div style={{ display:'flex', alignItems:'center', gap:5, background:'#450a0a', border:'1px solid #991b1b', borderRadius:20, padding:'3px 10px' }}>
          <div style={{ width:7, height:7, background:'#ef4444', borderRadius:'50%', animation:'pulse 2s infinite' }}/>
          <span style={{ color:'#ef4444', fontSize:11, fontWeight:800 }}>LIVE</span>
        </div>

        <span style={{ color:'#fff', fontWeight:700, fontSize:14, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
          {session?.title || 'Live Class'}
        </span>

        {/* Timer */}
        <div style={{ display:'flex', alignItems:'center', gap:5, color:'#64748b', fontSize:12 }}>
          <Clock size={13}/> {fmt(elapsed)}
        </div>

        {/* Attendance count for teacher */}
        {isFaculty && (
          <div style={{ display:'flex', alignItems:'center', gap:5, background:'#14532d', border:'1px solid #166534', borderRadius:20, padding:'3px 10px' }}>
            <Users size={12} color="#22c55e"/>
            <span style={{ color:'#22c55e', fontSize:11, fontWeight:700 }}>{liveAtt.length} present</span>
          </div>
        )}

        {/* Join code */}
        <button onClick={copyCode}
          style={{ display:'flex', alignItems:'center', gap:5, background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'5px 10px', color:'#a5b4fc', cursor:'pointer', fontSize:12, fontWeight:700 }}>
          {copied ? <Check size={13} color="#22c55e"/> : <Copy size={13}/>}
          {copied ? 'Copied!' : `Code: ${session?.joinCode || '—'}`}
        </button>

        {/* End session (faculty) */}
        {isFaculty && (
          <button onClick={endSession}
            style={{ display:'flex', alignItems:'center', gap:5, background:'#7f1d1d', border:'1px solid #991b1b', borderRadius:10, padding:'5px 12px', color:'#fca5a5', cursor:'pointer', fontSize:12, fontWeight:700 }}>
            <Phone size={13}/> End
          </button>
        )}
      </div>

      {/* Attention alert banner (for student) */}
      {attAlert && !isFaculty && (
        <div style={{ background:'#7c2d12', borderBottom:'2px solid #ef4444', padding:'10px 16px', display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
          <span style={{ fontSize:16 }}>🔔</span>
          <span style={{ color:'#fca5a5', fontSize:13, fontWeight:600 }}>{attAlert}</span>
          <button onClick={()=>setAttAlert('')} style={{ marginLeft:'auto', background:'none', border:'none', color:'#fca5a5', cursor:'pointer', fontSize:18 }}>×</button>
        </div>
      )}

      {/* Body */}
      <div style={{ flex:1, display:'flex', overflow:'hidden' }}>

        {/* ── Stage (left) ─────────────────────────────── */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', padding:10, gap:8, minWidth:0, overflow:'hidden' }}>

          {/* Video placeholder */}
          <div style={{ flex:1, background:'linear-gradient(135deg,#1e293b,#0f172a)', borderRadius:16, border:'1px solid #334155', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', position:'relative', minHeight:0 }}>

            {/* Announcement banner */}
            {alert && (
              <div style={{ position:'absolute', top:10, left:10, right:10, background:'#854d0e', border:'1px solid #a16207', borderRadius:12, padding:'10px 16px', display:'flex', gap:8, alignItems:'center', zIndex:10 }}>
                <span style={{ fontSize:16 }}>📢</span>
                <span style={{ color:'#fef08a', fontSize:13, fontWeight:600 }}>{alert}</span>
              </div>
            )}

            <Av name={user?.name} size={72} color={isFaculty?'#7c3aed':'#0891b2'}/>
            <p style={{ color:'#fff', fontSize:16, fontWeight:700, margin:'12px 0 2px' }}>{user?.name}</p>
            <p style={{ color:'#64748b', fontSize:12, textTransform:'capitalize', margin:0 }}>{user?.role}</p>

            <div style={{ display:'flex', flexWrap:'wrap', gap:6, justifyContent:'center', marginTop:12, padding:'0 20px' }}>
              {people.map(p => (
                <div key={p.socketId||p.id} style={{ display:'flex', alignItems:'center', gap:5, background:'#1e293b', borderRadius:20, padding:'4px 10px', border:'1px solid #334155' }}>
                  <Av name={p.name} size={16} color={['expert','admin'].includes(p.role)?'#7c3aed':'#0891b2'}/>
                  <span style={{ color:'#e2e8f0', fontSize:11 }}>{p.name}</span>
                </div>
              ))}
            </div>

            {/* Teacher broadcast input */}
            {isFaculty && (
              <div style={{ position:'absolute', bottom:12, left:12, right:12, display:'flex', gap:8 }}>
                <input value={broadcastMsg} onChange={e=>setBroadcastMsg(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&broadcast()}
                  placeholder="📢 Announcement to all students…"
                  style={{ flex:1, padding:'9px 14px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:12, outline:'none' }}/>
                <button onClick={broadcast}
                  style={{ background:'#eab308', border:'none', borderRadius:10, padding:'9px 14px', color:'#000', fontWeight:800, cursor:'pointer', fontSize:14 }}>📢</button>
              </div>
            )}
          </div>

          {/* Controls */}
          <div style={{ display:'flex', justifyContent:'center', gap:10, flexShrink:0 }}>
            <button onClick={()=>setMicOn(o=>!o)}
              style={{ width:44, height:44, borderRadius:'50%', border:'none', cursor:'pointer', background:micOn?'#334155':'#7f1d1d', display:'flex', alignItems:'center', justifyContent:'center' }}>
              {micOn ? <Mic size={18} color="#fff"/> : <MicOff size={18} color="#fca5a5"/>}
            </button>
            <button onClick={()=>setCamOn(o=>!o)}
              style={{ width:44, height:44, borderRadius:'50%', border:'none', cursor:'pointer', background:camOn?'#334155':'#7f1d1d', display:'flex', alignItems:'center', justifyContent:'center' }}>
              {camOn ? <Video size={18} color="#fff"/> : <VideoOff size={18} color="#fca5a5"/>}
            </button>
            {!isFaculty && (
              <button onClick={raiseHand}
                style={{ width:44, height:44, borderRadius:'50%', border:'none', cursor:'pointer', background:handRaised?'#854d0e':'#334155', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>
                ✋
              </button>
            )}
            {isFaculty && (
              <button onClick={()=>setShowPollForm(true)}
                style={{ height:44, padding:'0 16px', borderRadius:22, border:'none', cursor:'pointer', background:'#334155', color:'#fff', fontSize:13, fontWeight:600, display:'flex', alignItems:'center', gap:6 }}>
                <BarChart2 size={16}/> Poll
              </button>
            )}
            <button onClick={() => navigate('/dashboard')}
              style={{ width:44, height:44, borderRadius:'50%', border:'none', cursor:'pointer', background:'#dc2626', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Phone size={18} color="#fff" style={{ transform:'rotate(135deg)' }}/>
            </button>
          </div>
        </div>

        {/* ── Sidebar (right) ───────────────────────────── */}
        <div style={{ width:290, flexShrink:0, borderLeft:'1px solid #334155', background:'#1e293b', display:'flex', flexDirection:'column' }}>

          {/* Tabs */}
          <div style={{ display:'flex', borderBottom:'1px solid #334155', flexShrink:0, overflowX:'auto' }}>
            {TABS.map(({ k, Icon, label, badge }) => (
              <button key={k} onClick={()=>setTab(k)}
                style={{ flex:1, minWidth:0, padding:'10px 4px', border:'none', cursor:'pointer', position:'relative',
                  background: tab===k?'#0f172a':'transparent',
                  color: tab===k?'#818cf8':'#64748b',
                  borderBottom: tab===k?'2px solid #6366f1':'2px solid transparent',
                  fontSize:10, fontWeight:tab===k?700:400, display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
                <Icon size={14}/>
                {label}
                {badge > 0 && (
                  <span style={{ position:'absolute', top:4, right:4, minWidth:14, height:14, background:'#ef4444', borderRadius:99, fontSize:9, color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, padding:'0 3px' }}>{badge}</span>
                )}
              </button>
            ))}
          </div>

          {/* Tab body */}
          <div style={{ flex:1, overflowY:'auto', padding:10 }}>

            {/* CHAT */}
            {tab==='chat' && (
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {messages.length===0 && <p style={{ color:'#475569', fontSize:12, textAlign:'center', marginTop:20 }}>No messages yet.</p>}
                {messages.map((msg,i) => {
                  if (msg.system) return (
                    <div key={i} style={{ textAlign:'center' }}>
                      <span style={{ background:'#0f172a', color:'#64748b', fontSize:11, padding:'3px 10px', borderRadius:20, border:'1px solid #334155' }}>{msg.text}</span>
                    </div>
                  );
                  const mine = msg.user?.id === user._id;
                  return (
                    <div key={i} style={{ display:'flex', gap:6, flexDirection:mine?'row-reverse':'row' }}>
                      <Av name={msg.user?.name} size={24} color={['expert','admin'].includes(msg.user?.role)?'#7c3aed':'#0891b2'}/>
                      <div style={{ maxWidth:'76%', display:'flex', flexDirection:'column', alignItems:mine?'flex-end':'flex-start', gap:2 }}>
                        <span style={{ color:'#475569', fontSize:10 }}>{msg.user?.name}</span>
                        <div style={{ padding:'7px 11px', borderRadius:mine?'10px 3px 10px 10px':'3px 10px 10px 10px', background:mine?'#4f46e5':'#334155', color:'#fff', fontSize:13 }}>{msg.text}</div>
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEnd}/>
              </div>
            )}

            {/* Q&A */}
            {tab==='qa' && (
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {questions.length===0 && <p style={{ color:'#475569', fontSize:12, textAlign:'center', marginTop:20 }}>No questions yet.</p>}
                {questions.map(q => (
                  <div key={q.id} style={{ background:q.answered?'#052e16':'#1e293b', border:`1px solid ${q.answered?'#166534':'#334155'}`, borderRadius:12, padding:12 }}>
                    <p style={{ color:'#fff', fontSize:13, margin:'0 0 6px' }}>{q.question}</p>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ color:'#64748b', fontSize:11 }}>— {q.user?.name}</span>
                      {q.answered ? <span style={{ color:'#4ade80', fontSize:11 }}>✓ Answered</span>
                        : isFaculty
                          ? <button onClick={()=>answerQ(q)} style={{ background:'#4f46e5', border:'none', borderRadius:6, padding:'3px 8px', color:'#fff', fontSize:11, cursor:'pointer' }}>Answer</button>
                          : <span style={{ color:'#fbbf24', fontSize:11 }}>Pending</span>
                      }
                    </div>
                    {q.answer && <p style={{ color:'#86efac', fontSize:12, marginTop:8, paddingTop:8, borderTop:'1px solid #166534' }}>💬 {q.answer}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* POLLS */}
            {tab==='polls' && (
              <div>
                {polls.length===0 && <p style={{ color:'#475569', fontSize:12, textAlign:'center', marginTop:20 }}>{isFaculty?'Click Poll button to create.':'No polls yet.'}</p>}
                {polls.map(poll => {
                  const total  = poll.options.reduce((s,o)=>s+o.votes,0);
                  const myVote = poll.votes?.[user._id];
                  return (
                    <div key={poll.id} style={{ background:'#0f172a', border:'1px solid #334155', borderRadius:12, padding:14, marginBottom:12 }}>
                      <p style={{ color:'#fff', fontWeight:600, fontSize:13, marginBottom:10 }}>{poll.question}</p>
                      {poll.options.map((opt,i) => (
                        <PollOpt key={i} opt={opt} total={total} voted={myVote!==undefined} onClick={()=>myVote===undefined&&votePoll(poll.id,i)}/>
                      ))}
                      <p style={{ color:'#475569', fontSize:11, marginTop:4 }}>{total} votes</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ATTENDANCE (teacher only) */}
            {tab==='attendance' && isFaculty && (
              <div>
                <div style={{ background:'#0f172a', border:'1px solid #334155', borderRadius:12, padding:14, marginBottom:12 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ color:'#94a3b8', fontSize:12, fontWeight:600 }}>Students Present</span>
                    <span style={{ color:'#22c55e', fontSize:20, fontWeight:800 }}>{liveAtt.length}</span>
                  </div>
                </div>

                {liveAtt.length === 0 && <p style={{ color:'#475569', fontSize:12, textAlign:'center', padding:16 }}>No students yet.</p>}
                {liveAtt.map(e => (
                  <div key={e.id} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 4px', borderBottom:'1px solid #0f172a' }}>
                    <Av name={e.name} size={28} color="#22c55e"/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <p style={{ color:'#fff', fontSize:13, fontWeight:600, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{e.name}</p>
                      <p style={{ color:'#64748b', fontSize:11, margin:0 }}>Joined {e.joinedAt ? new Date(e.joinedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : '—'}</p>
                    </div>
                    {/* Live duration */}
                    <div style={{ display:'flex', alignItems:'center', gap:4, background:'#14532d', border:'1px solid #166534', borderRadius:8, padding:'3px 8px', flexShrink:0 }}>
                      <Clock size={11} color="#22c55e"/>
                      <span style={{ color:'#22c55e', fontSize:11, fontFamily:'monospace', fontWeight:700 }}>{fmtMs(e.durationMs||0)}</span>
                    </div>
                    {/* Alert button */}
                    <button onClick={()=>sendAlert(e.id,e.name)}
                      style={{ background:'#7f1d1d', border:'1px solid #991b1b', borderRadius:8, padding:'4px 8px', color:'#fca5a5', fontSize:11, cursor:'pointer', flexShrink:0 }}>
                      🔔
                    </button>
                  </div>
                ))}

                {/* Students in room but not tracked */}
                {people.filter(p=>p.role==='student'&&!liveAtt.find(a=>a.id===p.id)).map(p=>(
                  <div key={p.id} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 4px', opacity:0.5 }}>
                    <Av name={p.name} size={28} color="#334155"/>
                    <span style={{ color:'#64748b', fontSize:13 }}>{p.name}</span>
                    <span style={{ color:'#475569', fontSize:11, marginLeft:'auto' }}>Joining…</span>
                  </div>
                ))}
              </div>
            )}

            {/* PEOPLE */}
            {tab==='people' && (
              <div>
                {people.length===0 && <p style={{ color:'#475569', fontSize:12, textAlign:'center', marginTop:20 }}>Only you.</p>}
                {people.map(p => (
                  <div key={p.socketId||p.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 4px', borderBottom:'1px solid #0f172a' }}>
                    <Av name={p.name} size={32} color={['expert','admin'].includes(p.role)?'#7c3aed':'#0891b2'}/>
                    <div>
                      <p style={{ color:'#fff', fontSize:13, margin:0 }}>{p.name}</p>
                      <p style={{ color:'#64748b', fontSize:11, margin:0, textTransform:'capitalize' }}>{p.role}</p>
                    </div>
                    {['expert','admin'].includes(p.role) && (
                      <span style={{ marginLeft:'auto', fontSize:10, background:'#4338ca', color:'#a5b4fc', padding:'2px 8px', borderRadius:20 }}>Host</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Input bar */}
          <div style={{ padding:8, borderTop:'1px solid #334155', flexShrink:0 }}>
            {tab==='chat' && (
              <div style={{ display:'flex', gap:6 }}>
                <input value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendChat()} placeholder="Message…"
                  style={{ flex:1, padding:'9px 12px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:12, outline:'none' }}/>
                <button onClick={sendChat} style={{ padding:'9px 12px', background:'#6366f1', border:'none', borderRadius:10, cursor:'pointer' }}>
                  <Send size={15} color="#fff"/>
                </button>
              </div>
            )}
            {tab==='qa' && (
              <div style={{ display:'flex', gap:6 }}>
                <input value={qaInput} onChange={e=>setQaInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendQA()} placeholder="Ask a question…"
                  style={{ flex:1, padding:'9px 12px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:12, outline:'none' }}/>
                <button onClick={sendQA} style={{ padding:'9px 12px', background:'#6366f1', border:'none', borderRadius:10, cursor:'pointer' }}>
                  <Send size={15} color="#fff"/>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Poll creation modal */}
      {showPollForm && (
        <div style={{ position:'fixed', inset:0, background:'#000000bb', display:'flex', alignItems:'center', justifyContent:'center', zIndex:99, padding:16 }}>
          <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:20, padding:24, width:'100%', maxWidth:380 }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:16 }}>
              <h3 style={{ color:'#fff', fontWeight:800, fontSize:16, margin:0 }}>Create Poll</h3>
              <button onClick={()=>setShowPollForm(false)} style={{ background:'none', border:'none', color:'#64748b', cursor:'pointer', fontSize:20 }}>×</button>
            </div>
            <input value={pollQ} onChange={e=>setPollQ(e.target.value)} placeholder="Poll question…"
              style={{ width:'100%', padding:'10px 14px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:13, outline:'none', boxSizing:'border-box', marginBottom:10 }}/>
            {pollOpts.map((o,i) => (
              <div key={i} style={{ display:'flex', gap:6, marginBottom:8 }}>
                <input value={o} onChange={e=>{const n=[...pollOpts];n[i]=e.target.value;setPollOpts(n);}} placeholder={`Option ${i+1}`}
                  style={{ flex:1, padding:'9px 14px', borderRadius:10, border:'1px solid #334155', background:'#0f172a', color:'#fff', fontSize:12, outline:'none' }}/>
                {pollOpts.length>2 && <button onClick={()=>setPollOpts(p=>p.filter((_,j)=>j!==i))} style={{ background:'none', border:'none', color:'#64748b', cursor:'pointer' }}><X size={16}/></button>}
              </div>
            ))}
            {pollOpts.length<5 && <button onClick={()=>setPollOpts(p=>[...p,''])} style={{ color:'#818cf8', background:'none', border:'none', cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', gap:4, marginBottom:12 }}><Plus size={12}/> Add option</button>}
            <button onClick={submitPoll} style={{ width:'100%', padding:12, background:'#6366f1', border:'none', borderRadius:10, color:'#fff', fontWeight:700, cursor:'pointer', fontSize:13 }}>Launch Poll</button>
          </div>
        </div>
      )}

      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  );
}
