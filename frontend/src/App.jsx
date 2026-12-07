import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Sidebar from './components/Sidebar';
import UploadScreen from './pages/Upload';
import PreviewScreen from './pages/Preview';
import LogsDashboard from './pages/Logs';
import { API_URL, errorDetail } from './lib/api';
import { formatSchedule } from './lib/post';

// Persistent layout for dashboard pages
function DashboardLayout({ user, onLogout, publishError, notice, onDismissError }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto h-full bg-slate-950 relative">
        {publishError && (
          <div className="sticky top-0 z-40 m-4 p-4 bg-rose-950/40 border border-rose-800/50 text-rose-200 text-sm rounded-xl flex items-start justify-between gap-4">
            <div className="flex items-start space-x-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <span>{publishError}</span>
            </div>
            <button onClick={onDismissError} className="text-rose-300 hover:text-white shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {notice && (
          <div className="m-4 p-4 bg-emerald-950/30 border border-emerald-800/50 text-emerald-200 text-sm rounded-xl">
            {notice}
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    // Check if user info is in localStorage for simple persist
    const stored = localStorage.getItem('hub_user');
    return stored ? JSON.parse(stored) : null;
  });
  
  const [token, setToken] = useState(() => {
    return localStorage.getItem('hub_token') || null;
  });

  const [currentPost, setCurrentPost] = useState(null);
  const [publishError, setPublishError] = useState(null);
  const [notice, setNotice] = useState(null);

  const handleLogin = (userInfo, authToken) => {
    setUser(userInfo);
    setToken(authToken);
    localStorage.setItem('hub_user', JSON.stringify(userInfo));
    localStorage.setItem('hub_token', authToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('hub_user');
    localStorage.removeItem('hub_token');
  };

  // Invalid/expired token: clear the stale session and force a real re-login,
  // rather than leaving the dashboard visible while every API call silently 401s.
  const handleSessionExpired = () => {
    handleLogout();
    window.location.href = '/login?expired=1';
  };

  const handleProcessPost = (postDetails) => {
    setNotice(null);
    setCurrentPost(postDetails);
  };

  const handlePublishPost = async ({ postId, platform, caption, scheduleAt }) => {
    setPublishError(null);
    setNotice(null);

    if (!postId) {
      setPublishError("This post was never saved to the server (no post ID), so it can't be sent to automation. Please create it again from Upload.");
      return;
    }

    const target = platform.toLowerCase();
    const payload = { platforms: [target] };
    if (caption) payload.captions = { [target]: caption };
    if (scheduleAt) payload.publish_at = scheduleAt;

    try {
      const res = await fetch(`${API_URL}/posts/${postId}/${scheduleAt ? 'schedule' : 'publish'}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.status === 401) {
        handleSessionExpired();
        return;
      }

      if (!res.ok) {
        setPublishError(`Failed to send this post to automation: ${await errorDetail(res)}`);
      } else if (scheduleAt) {
        setNotice(`${platform} post scheduled for ${formatSchedule(scheduleAt)}. It appears in the logs once it is sent.`);
      }
    } catch (err) {
      setPublishError(`Could not reach the backend: ${err.message}`);
    }
    // On success, the real status (pending/success/failed) is fetched by the Logs page
    // from the backend directly — no client-side log fabrication here.
  };

  return (
    <Router>
      <Routes>
        {/* Auth routes */}
        <Route 
          path="/login" 
          element={user ? <Navigate to="/dashboard" replace /> : <Login onLogin={handleLogin} />} 
        />
        <Route 
          path="/signup" 
          element={user ? <Navigate to="/dashboard" replace /> : <Signup onLogin={handleLogin} />} 
        />

        {/* Dashboard Shell with nested routes */}
        <Route
          path="/dashboard"
          element={
            <DashboardLayout
              user={user}
              onLogout={handleLogout}
              publishError={publishError}
              notice={notice}
              onDismissError={() => setPublishError(null)}
            />
          }
        >
          <Route index element={<Navigate to="/dashboard/upload" replace />} />
          <Route
            path="upload"
            element={<UploadScreen onProcessPost={handleProcessPost} token={token} onSessionExpired={handleSessionExpired} />}
          />
          <Route 
            path="preview" 
            element={<PreviewScreen currentPost={currentPost} onPublishPost={handlePublishPost} />} 
          />
          <Route
            path="logs"
            element={<LogsDashboard token={token} onSessionExpired={handleSessionExpired} />}
          />
        </Route>

        {/* Fallbacks */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}
