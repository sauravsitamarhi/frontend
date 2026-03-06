import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

const Login          = lazy(() => import('./pages/Login'));
const Register       = lazy(() => import('./pages/Register'));
const Dashboard      = lazy(() => import('./pages/Dashboard'));
const LiveRoom       = lazy(() => import('./pages/LiveRoom'));
const JoinLive       = lazy(() => import('./pages/JoinLive'));

const Spin = () => (
  <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#0f172a' }}>
    <div style={{ width:36, height:36, border:'3px solid #334155', borderTop:'3px solid #6366f1', borderRadius:'50%', animation:'spin 0.8s linear infinite' }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);

function Guard({ children, pub }) {
  const { user, loading } = useAuth();
  if (loading) return <Spin />;
  if (pub)  return !user ? children : <Navigate to="/dashboard" />;
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<Spin />}>
          <Routes>
            <Route path="/"           element={<Navigate to="/dashboard" />} />
            <Route path="/login"      element={<Guard pub><Login /></Guard>} />
            <Route path="/register"   element={<Guard pub><Register /></Guard>} />
            <Route path="/join"       element={<Guard><JoinLive /></Guard>} />
            <Route path="/live/:id"   element={<Guard><LiveRoom /></Guard>} />
            <Route path="/dashboard/*" element={<Guard><Dashboard /></Guard>} />
            <Route path="*"           element={<Navigate to="/dashboard" />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
