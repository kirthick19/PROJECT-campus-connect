import React, { useEffect, useState } from 'react';
import { Report, AdminStats, User } from '../types';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Users, 
  MessageSquare, 
  Calendar, 
  BookOpen, 
  Activity,
  UserCheck,
  Award,
  BookOpenCheck,
  Clock,
  Sparkles
} from 'lucide-react';

interface ModerationSectionProps {
  currentUser: User | null;
}

export default function ModerationSection({ currentUser }: ModerationSectionProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<number | null>(null);

  useEffect(() => {
    fetchModDashboard();
  }, [currentUser]);

  const fetchModDashboard = () => {
    setLoading(true);
    
    // Fetch stats and reports in parallel
    Promise.all([
      fetch('/api/moderation/stats').then((res) => res.json()),
      fetch('/api/moderation/reports').then((res) => res.json()),
    ])
      .then(([statsData, reportsData]) => {
        if (statsData) setStats(statsData);
        if (Array.isArray(reportsData)) setReports(reportsData);
      })
      .catch((err) => console.error('Error fetching admin data:', err))
      .finally(() => setLoading(false));
  };

  const handleResolve = async (reportId: number, action: 'approve' | 'hide') => {
    setActioningId(reportId);
    try {
      const res = await fetch(`/api/moderation/reports/${reportId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        // Remove locally or mark resolved
        setReports((prev) => prev.filter((r) => r.id !== reportId));
        // Update stats
        if (stats) {
          setStats({
            ...stats,
            pendingReports: Math.max(0, stats.pendingReports - 1),
          });
        }
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to complete moderation action');
      }
    } catch (err) {
      console.error('Error in moderate resolve action:', err);
    } finally {
      setActioningId(null);
    }
  };

  const isUserAdmin = currentUser?.role === 'admin';

  return (
    <div className="py-6" id="moderation-panel-section">
      
      {/* Title & Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="text-rose-700" size={24} />
            <span>Campus Security & Moderation Console</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Review flagged threads, dismiss false reports, investigate academic misconduct claims, and inspect AI safety triggers.</p>
        </div>
        
        <div className="text-right">
          <span className="px-2.5 py-1 text-xxs font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-md shadow-xxs font-mono uppercase">
            Active Identity: {currentUser?.username} ({currentUser?.role})
          </span>
        </div>
      </div>

      {/* Role Restriction warning */}
      {!isUserAdmin && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex gap-3">
          <AlertTriangle className="shrink-0 text-amber-600 mt-0.5" size={18} />
          <div>
            <p className="font-bold">Administrative Access Simulated</p>
            <p className="mt-1">In a public production system, this console is strictly locked to administrators. However, to allow full evaluation of the <strong>Campus Connect Admin Tooling</strong>, we have enabled interactive viewing and testing for your current session! Feel free to approve or hide posts.</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center gap-2">
          <Loader2 className="animate-spin text-rose-700" size={32} />
          <span>Polling campus safety logs and metric servers...</span>
        </div>
      )}

      {!loading && (
        <div className="space-y-6">
          
          {/* STATS OVERVIEW CARDS */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-xxs">
                <div className="text-slate-400 mb-1"><Users size={16} /></div>
                <p className="text-xxs font-semibold text-slate-500 uppercase tracking-wider">Total Campus Users</p>
                <p className="text-xl font-bold text-slate-900 mt-1 font-mono">{stats.totalUsers}</p>
              </div>

              <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-xxs">
                <div className="text-slate-400 mb-1"><MessageSquare size={16} /></div>
                <p className="text-xxs font-semibold text-slate-500 uppercase tracking-wider">Forum Threads</p>
                <p className="text-xl font-bold text-slate-900 mt-1 font-mono">{stats.totalPosts}</p>
              </div>

              <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-xxs bg-rose-50/20 border-rose-200">
                <div className="text-rose-600 mb-1"><AlertTriangle size={16} /></div>
                <p className="text-xxs font-semibold text-rose-700 uppercase tracking-wider">Pending Mod Review</p>
                <p className="text-xl font-bold text-rose-800 mt-1 font-mono">{stats.pendingReports}</p>
              </div>

              <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-xxs">
                <div className="text-slate-400 mb-1"><BookOpen size={16} /></div>
                <p className="text-xxs font-semibold text-slate-500 uppercase tracking-wider">Resource Folders</p>
                <p className="text-xl font-bold text-slate-900 mt-1 font-mono">{stats.totalResources}</p>
              </div>

              <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-xxs">
                <div className="text-slate-400 mb-1"><Calendar size={16} /></div>
                <p className="text-xxs font-semibold text-slate-500 uppercase tracking-wider">Active Campus Events</p>
                <p className="text-xl font-bold text-slate-900 mt-1 font-mono">{stats.activeEvents}</p>
              </div>
            </div>
          )}

          {/* REPORTS STREAM TABLE/CARDS */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Security Flag Queue</h3>
                <p className="text-xxs text-slate-500 mt-0.5">Real-time moderation feeds containing user reports and Gemini AI content safety flags.</p>
              </div>
              <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-200 rounded text-xxs font-mono font-bold">
                {reports.length} ACTIVE REVIEW ITEMS
              </span>
            </div>

            {reports.length === 0 && (
              <div className="py-20 text-center text-slate-500">
                <div className="w-12 h-12 bg-slate-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle size={20} />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">Campus queue is completely clear</h4>
                <p className="text-xs text-slate-500 mt-1">No pending reports or AI flags. The system is operating securely.</p>
              </div>
            )}

            {reports.length > 0 && (
              <div className="divide-y divide-slate-150">
                {reports.map((report) => {
                  const target = report.targetItem;
                  const isAIFlagged = report.reporterId === 'SYSTEM_AI';

                  return (
                    <div
                      id={`report-row-${report.id}`}
                      key={report.id}
                      className="p-5 hover:bg-slate-50/50 transition flex flex-col md:flex-row md:items-start justify-between gap-4"
                    >
                      
                      {/* Left: Report Metas & Context */}
                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div className="flex items-center gap-2 flex-wrap text-xxs font-mono">
                          {isAIFlagged ? (
                            <span className="px-2 py-0.5 bg-rose-600 text-white rounded font-bold flex items-center gap-1">
                              <Sparkles size={11} className="animate-spin" /> AI SECURITY SHIELD
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold border border-slate-200">
                              REPORTER: {report.reporterName}
                            </span>
                          )}

                          <span className="text-slate-400">•</span>

                          <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded capitalize font-semibold border border-slate-200">
                            TARGET: {report.targetType.toUpperCase()} #{report.targetId}
                          </span>

                          <span className="text-slate-400">•</span>

                          <span className="text-slate-400 flex items-center gap-1 font-semibold">
                            <Clock size={11} /> {new Date(report.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        {/* Report Reason */}
                        <div>
                          <p className="text-xs font-semibold text-slate-500">Flagged Reason:</p>
                          <p className="text-xs font-bold text-rose-700 mt-0.5 italic">"{report.reason}"</p>
                        </div>

                        {/* Content Card Preview */}
                        <div className="p-3 bg-slate-100/70 border border-slate-200 rounded-lg text-xs text-slate-800 space-y-1">
                          {target ? (
                            <>
                              <p className="text-xxs font-mono text-slate-500">Author: <strong className="text-slate-700">{target.authorName}</strong></p>
                              {target.title && <p className="font-bold text-slate-900 mt-1">{target.title}</p>}
                              {target.subjectCode && <p className="font-bold font-mono text-indigo-700 text-xxs mt-0.5">Subject: {target.subjectCode}</p>}
                              <p className="text-slate-700 mt-1.5 leading-relaxed whitespace-pre-wrap">{target.content || target.description}</p>
                            </>
                          ) : (
                            <p className="text-slate-400 italic font-mono text-xxs">Target content item has been deleted or is missing.</p>
                          )}
                        </div>
                      </div>

                      {/* Right: Actions Button Row */}
                      <div className="flex md:flex-col gap-2 shrink-0 self-end md:self-start">
                        {/* Action: Approve / Dismiss */}
                        <button
                          id={`btn-mod-approve-${report.id}`}
                          onClick={() => handleResolve(report.id, 'approve')}
                          disabled={actioningId === report.id}
                          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-200 transition cursor-pointer shadow-xxs shrink-0"
                        >
                          <CheckCircle size={14} className="text-emerald-600" />
                          <span>Approve & Dismiss</span>
                        </button>

                        {/* Action: Hide / Take down */}
                        <button
                          id={`btn-mod-hide-${report.id}`}
                          onClick={() => handleResolve(report.id, 'hide')}
                          disabled={actioningId === report.id}
                          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-lg border border-rose-200 transition cursor-pointer shadow-xxs shrink-0"
                        >
                          <XCircle size={14} className="text-rose-600" />
                          <span>Take Down / Hide</span>
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
