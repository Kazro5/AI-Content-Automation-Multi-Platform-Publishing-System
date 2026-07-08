import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Sidebar from './components/Sidebar';
import UploadScreen from './pages/Upload';
import PreviewScreen from './pages/Preview';
import LogsDashboard from './pages/Logs';

// Persistent layout for dashboard pages
function DashboardLayout({ user, onLogout }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto h-full bg-slate-950 relative">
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

  // Pre-load with beautiful mock database log records
  const [logs, setLogs] = useState([
    {
      id: 1,
      title: "Open-source Pipeline launch",
      platform: "LinkedIn",
      status: "Success",
      statusCode: 200,
      timestamp: "Today at 9:14 AM",
      action: "n8n_webhook_trigger",
      postUrl: "https://www.linkedin.com/feed/update/urn:li:activity:7849182390/",
      message: "Webhook triggered successfully. n8n workflow parsed payload and completed posting session.",
      rawPayload: {
        event: "publish_post",
        platform: "LinkedIn",
        n8n_workflow_id: "w_8f9g8h",
        execution_id: "exec_109283",
        status: "completed",
        response: {
          linkedin_post_id: "urn:li:activity:7849182390",
          urn_url: "https://www.linkedin.com/feed/update/urn:li:activity:7849182390/",
          timestamp: "2026-07-01T08:14:22Z"
        }
      }
    },
    {
      id: 2,
      title: "Open-source Pipeline launch",
      platform: "Twitter/X",
      status: "Success",
      statusCode: 200,
      timestamp: "Today at 9:15 AM",
      action: "n8n_webhook_trigger",
      postUrl: "https://x.com/hub_runner/status/18029384019",
      message: "Direct API injection succeeded. Received platform confirmation payload.",
      rawPayload: {
        event: "publish_post",
        platform: "Twitter/X",
        n8n_workflow_id: "w_8f9g8h",
        execution_id: "exec_109284",
        status: "completed",
        response: {
          tweet_id: "18029384019",
          url: "https://x.com/hub_runner/status/18029384019",
          created_at: "Wed Jul 01 08:15:02 +0000 2026"
        }
      }
    },
    {
      id: 3,
      title: "Core Infrastructure Migration Summary",
      platform: "TikTok",
      status: "Failed",
      statusCode: 401,
      timestamp: "Yesterday at 4:32 PM",
      action: "n8n_webhook_trigger",
      postUrl: null,
      message: "Failed to publish. OAuth token has expired or is invalid. Please reconnect account.",
      rawPayload: {
        event: "publish_post",
        platform: "TikTok",
        error_details: {
          code: "INVALID_ACCESS_TOKEN",
          message: "The access token provided has expired or is malformed.",
          action_required: "Re-authenticate TikTok account credentials on settings screen."
        },
        n8n_workflow_id: "w_3d2r9e",
        execution_id: "exec_108201",
        status: "failed"
      }
    },
    {
      id: 4,
      title: "API Design Boilerplate specs",
      platform: "Instagram",
      status: "Success",
      statusCode: 200,
      timestamp: "Yesterday at 11:20 AM",
      action: "api_call",
      postUrl: "https://instagram.com/p/C8y2j8hN-xL/",
      message: "Media container initialized and published successfully via Meta graph API.",
      rawPayload: {
        event: "publish_post",
        platform: "Instagram",
        meta_container_id: "180029384019",
        status: "completed",
        response: {
          media_id: "180029384019_instagram",
          permalink: "https://instagram.com/p/C8y2j8hN-xL/",
          timestamp: "2026-06-30T10:20:11Z"
        }
      }
    }
  ]);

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

  const handleProcessPost = (postDetails) => {
    setCurrentPost(postDetails);
  };

  const handlePublishPost = async (publishDetails) => {
    const isImmediate = publishDetails.time === 'Publish Immediately';
    const isN8n = publishDetails.action === 'n8n_webhook_trigger';

    if (isN8n && publishDetails.postId) {
      try {
        const endpoint = isImmediate 
          ? `http://localhost:9000/api/v1/posts/${publishDetails.postId}/publish`
          : `http://localhost:9000/api/v1/posts/${publishDetails.postId}/schedule`;

        const payload = isImmediate 
          ? { platforms: [publishDetails.platform] }
          : { platforms: [publishDetails.platform], publish_at: publishDetails.time };

        await fetch(endpoint, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}` 
          },
          body: JSON.stringify(payload)
        });
      } catch (err) {
        console.error("Failed to trigger backend publish route", err);
      }
    }

    // Generate new log (UI Mock logic alongside real call)
    const now = new Date();
    const newLog = {
      id: logs.length + 1,
      title: publishDetails.title,
      platform: publishDetails.platform,
      status: publishDetails.action === 'Approve' ? 'Success' : 'Success', // Treat both as success for mock pipeline
      statusCode: 200,
      timestamp: "Just now",
      action: publishDetails.action,
      postUrl: publishDetails.platform === 'Instagram' ? "https://instagram.com/p/mock-post" :
               publishDetails.platform === 'Twitter/X' ? "https://x.com/mock-post" :
               publishDetails.platform === 'LinkedIn' ? "https://linkedin.com/mock-post" :
               "https://tiktok.com/mock-post",
      message: `Triggered by user interface. Process [${publishDetails.action}] completed. Core copy dispatched: "${publishDetails.caption.substring(0, 70)}..."`,
      rawPayload: {
        client_action: publishDetails.action,
        timestamp: now.toISOString(),
        payload: {
          caption: publishDetails.caption,
          hashtags: publishDetails.hashtags,
          recommended_posting_time: publishDetails.time,
          asset: {
            type: publishDetails.fileType || 'text',
            url: publishDetails.fileUrl || null
          }
        },
        connection_status: "connected",
        n8n_webhook_status: publishDetails.action === 'n8n_webhook_trigger' ? "webhook_received_200" : "locally_approved"
      }
    };

    setLogs(prev => [newLog, ...prev]);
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
        <Route path="/dashboard" element={<DashboardLayout user={user} onLogout={handleLogout} />}>
          <Route index element={<Navigate to="/dashboard/upload" replace />} />
          <Route 
            path="upload" 
            element={<UploadScreen onProcessPost={handleProcessPost} token={token} />} 
          />
          <Route 
            path="preview" 
            element={<PreviewScreen currentPost={currentPost} onPublishPost={handlePublishPost} />} 
          />
          <Route 
            path="logs" 
            element={<LogsDashboard logs={logs} />} 
          />
        </Route>

        {/* Fallbacks */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}
