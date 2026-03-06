import React, { useState } from 'react';
import { Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, BookOpen, Radio, ClipboardList,
  User, LogOut, ChevronLeft, ChevronRight, Menu
} from 'lucide-react';

// Pages loaded directly (no lazy — avoids chunk errors in dev)
import StudentHome   from './dashboard/StudentHome';
import TeacherHome   from './dashboard/TeacherHome';
import AdminHome     from './dashboard/AdminHome';
import CoursesPage   from './dashboard/CoursesPage';
import ProfilePage   from './dashboard/ProfilePage';
import AttendancePage from './dashboard/AttendancePage';

const S = {
  wrap: { display:'flex', minHeight:'100vh', background:'#0f172a' },
  sidebar: (open) => ({
    width: open ? 220 : 64, flexShrink:0, background:'#1e293b',
    borderRight:'1px solid #334155', display:'flex', flexDirection:'column',
    transition:'width .25s', overflow:'hidden', position:'sticky', top:0, height:'100vh',
  }),
  logo: { padding:'18px 16px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid #334155', flexShrink:0 },
  nav:  { flex:1, padding:'10px 8px', overflowY:'auto' },
  link: (active) => ({
    display:'flex', alignItems:'center', gap:10, padding:'10px 10px', borderRadius:10,
    color: active ? '#fff' : '#94a3b8', background: active ? '#6366f1' : 'transparent',
    textDecoration:'none', fontSize:13, fontWeight:500, marginBottom:4,
    transition:'background .15s, color .15s', whiteSpace:'nowrap', overflow:'hidden',
  }),
  footer: { padding:'10px 8px', borderTop:'1px solid #334155', flexShrink:0 },
  main: { flex:1, overflow:'auto', padding:'28px 24px' },
  toggle: {
    width:28, height:28, borderRadius:8, background:'#334155', border:'none',
    color:'#94a3b8', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
  },
};

const NAV = {
  student: [
    { to:'.',          icon:LayoutDashboard, label:'Home'       },
    { to:'courses',    icon:BookOpen,        label:'Courses'    },
    { to:'join-live',  icon:Radio,           label:'Join Live'  },
    { to:'attendance', icon:ClipboardList,   label:'Attendance' },
    { to:'profile',    icon:User,            label:'Profile'    },
  ],
  expert: [
    { to:'.',          icon:LayoutDashboard, label:'Home'       },
    { to:'courses',    icon:BookOpen,        label:'My Courses' },
    { to:'join-live',  icon:Radio,           label:'Live Class' },
    { to:'attendance', icon:ClipboardList,   label:'Attendance' },
    { to:'profile',    icon:User,            label:'Profile'    },
  ],
  local: [
    { to:'.',          icon:LayoutDashboard, label:'Home'       },
    { to:'attendance', icon:ClipboardList,   label:'Attendance' },
    { to:'profile',    icon:User,            label:'Profile'    },
  ],
  admin: [
    { to:'.',       icon:LayoutDashboard, label:'Dashboard' },
    { to:'courses', icon:BookOpen,        label:'Courses'   },
    { to:'profile', icon:User,            label:'Profile'   },
  ],
};

function Sidebar({ open, setOpen }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const links = NAV[user?.role] || NAV.student;

  return (
    <div style={S.sidebar(open)}>
      {/* Logo row */}
      <div style={S.logo}>
        <span style={{ fontSize:24, flexShrink:0 }}>🎓</span>
        {open && <span style={{ color:'#fff', fontWeight:800, fontSize:16 }}>EduClass</span>}
        <button style={{ ...S.toggle, marginLeft:'auto' }} onClick={() => setOpen(o => !o)}>
          {open ? <ChevronLeft size={14}/> : <ChevronRight size={14}/>}
        </button>
      </div>

      {/* User chip */}
      {open && (
        <div style={{ margin:'10px 8px', padding:'10px 12px', background:'#0f172a', borderRadius:10, border:'1px solid #334155' }}>
          <p style={{ color:'#fff', fontSize:13, fontWeight:600, margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.name}</p>
          <p style={{ color:'#64748b', fontSize:11, margin:0, textTransform:'capitalize' }}>{user?.role}</p>
        </div>
      )}

      {/* Nav links */}
      <nav style={S.nav}>
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '.'} style={({ isActive }) => S.link(isActive)}>
            <Icon size={18} style={{ flexShrink:0 }}/>
            {open && label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div style={S.footer}>
        <button
          onClick={() => { logout(); nav('/login'); }}
          style={{ ...S.link(false), background:'none', border:'none', cursor:'pointer', width:'100%', textAlign:'left' }}
        >
          <LogOut size={18} style={{ flexShrink:0 }}/>
          {open && 'Logout'}
        </button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [open, setOpen] = useState(true);
  if (!user) return <Navigate to="/login" />;

  const Home = user.role === 'admin' ? AdminHome
             : user.role === 'student' ? StudentHome
             : TeacherHome;

  return (
    <div style={S.wrap}>
      <Sidebar open={open} setOpen={setOpen} />
      <main style={S.main}>
        <Routes>
          <Route index           element={<Home />} />
          <Route path="courses"  element={<CoursesPage />} />
          <Route path="join-live" element={<Navigate to="/join" />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="profile"  element={<ProfilePage />} />
          <Route path="*"        element={<Navigate to="." />} />
        </Routes>
      </main>
    </div>
  );
}
