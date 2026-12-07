import React, { useState, useEffect, useCallback } from 'react';
import {
  Terminal,
  Search,
  Filter,
  ExternalLink,
  X,
  Database,
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2
} from 'lucide-react';
import { API_URL, errorDetail } from '../lib/api';

const STATUS_META = {
  pending: {
    label: 'Pending',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    dot: 'bg-amber-400 animate-pulse',
  },
  success: {
    label: 'Success',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-400',
  },
  failed: {
    label: 'Failed',
    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    dot: 'bg-rose-400',
  },
};

function formatTimestamp(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function LogsDashboard({ token, onSessionExpired }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchLogs = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/posts/published`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        onSessionExpired();
      } else if (response.ok) {
        setLogs(await response.json());
        setLoadError('');
      } else {
        setLoadError(await errorDetail(response));
      }
    } catch (err) {
      setLoadError(`Could not reach the backend: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [token, onSessionExpired]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Poll quickly while a result is pending (so success/failed appears once n8n
  // calls back), slowly otherwise (to pick up scheduled posts), and not at all
  // while the tab is hidden.
  const hasPending = logs.some((log) => log.status === 'pending');
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchLogs();
    }, hasPending ? 4000 : 30000);
    return () => clearInterval(interval);
  }, [hasPending, fetchLogs]);

  const filteredLogs = logs.filter((log) => {
    const title = log.title || '';
    const matchesSearch =
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.platform.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || log.status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const countByStatus = (status) => logs.filter((l) => l.status === status).length;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <Terminal className="w-8 h-8 text-brand-400" />
            <span>Publishing Audit Logs</span>
          </h2>
          <p className="text-slate-400 mt-1">Live status pulled from the backend and n8n automation runs.</p>
        </div>

        {/* Status quick cards */}
        <div className="flex items-center space-x-4">
          <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center space-x-2.5">
            <Clock className="w-4 h-4 text-amber-400" />
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Pending</p>
              <p className="text-sm font-bold text-white">{countByStatus('pending')}</p>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center space-x-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Success</p>
              <p className="text-sm font-bold text-white">{countByStatus('success')}</p>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400" />
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Failed</p>
              <p className="text-sm font-bold text-white">{countByStatus('failed')}</p>
            </div>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="mb-4 p-4 bg-rose-950/30 border border-rose-800/50 text-rose-200 text-sm rounded-xl">
          {loadError}
        </div>
      )}

      {/* Filters & Actions Panel */}
      <div className="bg-slate-900 border border-slate-850 p-4 rounded-t-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search by title or platform..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40 text-sm"
          />
        </div>

        {/* Status Dropdown */}
        <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider flex items-center space-x-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter Status</span>
          </span>
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
            {['All', 'Pending', 'Success', 'Failed'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === status
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-slate-900 border-x border-b border-slate-850 rounded-b-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-850 bg-slate-950/40 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-4 px-6">Post Title</th>
                <th className="py-4 px-6">Target Platform</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6">Timestamp</th>
                <th className="py-4 px-6 text-right">External Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500 text-sm font-medium">
                    <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
                    Loading publishing history...
                  </td>
                </tr>
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => {
                  const meta = STATUS_META[log.status] || STATUS_META.pending;
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-slate-850/40 cursor-pointer transition-colors group"
                    >
                      <td className="py-4 px-6 text-sm font-semibold text-white group-hover:text-brand-400 transition-colors">
                        <div className="truncate max-w-[200px] md:max-w-xs">{log.title || `Post #${log.post_id}`}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-xs font-medium bg-slate-950 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-lg capitalize">
                          {log.platform}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center space-x-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${meta.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                          <span>{meta.label}</span>
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-500 font-medium">
                        {formatTimestamp(log.published_at)}
                      </td>
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        {log.platform_url ? (
                          <a
                            href={log.platform_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center text-xs text-brand-400 hover:text-brand-300 font-semibold space-x-1 transition-colors"
                          >
                            <span>Live Post</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-650">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500 text-sm font-medium">
                    No publishing records matched your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* API Debugger Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            onClick={() => setSelectedLog(null)}
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
          />

          {/* Modal Content */}
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-850 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg border ${(STATUS_META[selectedLog.status] || STATUS_META.pending).badge}`}>
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-white">Publishing Detail</h4>
                  <p className="text-xs text-slate-500">Real status from published_posts + publishing_logs</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-500 hover:text-slate-350 bg-slate-950 border border-slate-850 p-1.5 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body (Scrollable) */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Quick Details */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">HTTP Code</p>
                  <p className="text-sm font-bold mt-0.5 text-white">{selectedLog.status_code ?? '—'}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Status</p>
                  <p className="text-sm font-bold text-white mt-0.5 capitalize">{selectedLog.status}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Platform</p>
                  <p className="text-sm font-bold text-white mt-0.5 capitalize">{selectedLog.platform}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Timestamp</p>
                  <p className="text-xs font-semibold text-white mt-1">{formatTimestamp(selectedLog.published_at)}</p>
                </div>
              </div>

              {/* Message */}
              <div>
                <p className="text-xs text-slate-400 font-bold uppercase mb-2">Latest Log Message</p>
                <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-xl text-xs text-slate-300 font-medium">
                  {selectedLog.response_message || 'Awaiting response from n8n automation...'}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-950 border-t border-slate-850 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="bg-slate-900 border border-slate-800 text-slate-300 hover:text-white px-5 py-2 rounded-xl text-xs font-semibold transition-colors"
              >
                Dismiss Debugger
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
