import React, { useState } from 'react';
import { 
  Terminal, 
  Search, 
  Filter, 
  ExternalLink, 
  ChevronRight, 
  X, 
  Database, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Info 
} from 'lucide-react';

export default function LogsDashboard({ logs }) {
  const [selectedLog, setSelectedLog] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Filter logs based on search query and status filter
  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          log.platform.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || 
                          (statusFilter === 'Success' && log.status === 'Success') ||
                          (statusFilter === 'Failed' && log.status === 'Failed');
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <Terminal className="w-8 h-8 text-brand-400" />
            <span>Publishing Audit Logs</span>
          </h2>
          <p className="text-slate-400 mt-1">Track automation webhooks, API delivery payloads, and external live URLs.</p>
        </div>
        
        {/* Status quick cards */}
        <div className="flex items-center space-x-4">
          <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center space-x-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Success</p>
              <p className="text-sm font-bold text-white">{logs.filter(l => l.status === 'Success').length}</p>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400" />
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Failed</p>
              <p className="text-sm font-bold text-white">{logs.filter(l => l.status === 'Failed').length}</p>
            </div>
          </div>
        </div>
      </div>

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
            {['All', 'Success', 'Failed'].map((status) => (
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
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr 
                    key={log.id} 
                    onClick={() => setSelectedLog(log)}
                    className="hover:bg-slate-850/40 cursor-pointer transition-colors group"
                  >
                    <td className="py-4 px-6 text-sm font-semibold text-white group-hover:text-brand-400 transition-colors">
                      <div className="truncate max-w-[200px] md:max-w-xs">{log.title}</div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-xs font-medium bg-slate-950 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-lg">
                        {log.platform}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center space-x-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${
                        log.status === 'Success' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          log.status === 'Success' ? 'bg-emerald-400' : 'bg-rose-400'
                        }`} />
                        <span>{log.status}</span>
                      </span>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-500 font-medium">
                      {log.timestamp}
                    </td>
                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      {log.postUrl ? (
                        <a 
                          href={log.postUrl} 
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
                ))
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
                <div className={`p-2 rounded-lg border ${
                  selectedLog.status === 'Success' 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}>
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-white">Webhook Response Payload</h4>
                  <p className="text-xs text-slate-500">Inspect raw HTTP payloads and n8n webhook feedback</p>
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
                  <p className={`text-sm font-bold mt-0.5 ${
                    selectedLog.status === 'Success' ? 'text-emerald-400' : 'text-rose-400'
                  }`}>{selectedLog.statusCode}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Webhook Event</p>
                  <p className="text-sm font-bold text-white mt-0.5 truncate">{selectedLog.action}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Platform</p>
                  <p className="text-sm font-bold text-white mt-0.5">{selectedLog.platform}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Timestamp</p>
                  <p className="text-xs font-semibold text-white mt-1">{selectedLog.timestamp}</p>
                </div>
              </div>

              {/* Action Log Message */}
              <div>
                <p className="text-xs text-slate-400 font-bold uppercase mb-2">Operation Summary</p>
                <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-xl text-xs text-slate-300 font-medium">
                  {selectedLog.message}
                </div>
              </div>

              {/* JSON Payload viewer */}
              <div>
                <p className="text-xs text-slate-400 font-bold uppercase mb-2 flex items-center justify-between">
                  <span>API Response JSON</span>
                  <span className="text-[10px] text-slate-500 font-normal normal-case select-none">Read-only payload representation</span>
                </p>
                <pre className="bg-slate-950 border border-slate-850 rounded-xl p-4 text-xs font-mono text-slate-300 overflow-x-auto leading-relaxed max-h-60 select-all">
                  {JSON.stringify(selectedLog.rawPayload, null, 2)}
                </pre>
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
