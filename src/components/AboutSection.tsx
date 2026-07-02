import React, { useEffect, useState } from 'react';
import { useTheme } from './ThemeContext';
import { 
  Info, 
  Database, 
  ShieldCheck, 
  Cpu, 
  BookOpen, 
  CheckCircle, 
  Globe, 
  Activity, 
  Users, 
  MessageSquare,
  BarChart,
  School
} from 'lucide-react';

export default function AboutSection() {
  const { theme } = useTheme();
  const [stats, setStats] = useState<any>({
    totalUsers: 6,
    totalPosts: 12,
    totalResources: 8,
    activeEvents: 5,
    pendingReports: 1
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/moderation/stats')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch stats');
        return res.json();
      })
      .then(data => {
        if (data) setStats(data);
      })
      .catch(err => console.warn('Could not fetch real database stats for about page, using defaults:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-2 animate-fade-in">
      
      {/* Intro Banner */}
      <div className={`rounded-2xl p-6 md:p-8 bg-gradient-to-br ${theme.bgGradient} text-white shadow-md relative overflow-hidden`}>
        <div className="relative z-10 max-w-2xl">
          <span className="px-2.5 py-1 bg-white/10 rounded-lg text-xxs font-mono font-semibold tracking-wider uppercase border border-white/5">
            Campus Hub Blueprint
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-3">
            Designed for Modern Collaboration & Student Interaction
          </h2>
          <p className="text-sm text-slate-200 mt-2 leading-relaxed">
            Campus Connect serves as an intuitive digital campus square, enabling students, club leaders, and academic faculty members to coordinate and share in an engaging, safe, and organized network.
          </p>
        </div>
        
        {/* Abstract background graphics */}
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-1/4 translate-y-1/4">
          <School size={300} />
        </div>
      </div>

      {/* Grid of Stats */}
      <div>
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Live Campus Telemetry</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4.5 rounded-xl border border-slate-200/60 shadow-xxs">
            <div className="flex items-center gap-2 text-slate-400 mb-1.5">
              <Users size={16} />
              <span className="text-xxs font-mono font-semibold uppercase tracking-wider">Active Students</span>
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.totalUsers || 6}</p>
          </div>

          <div className="bg-white p-4.5 rounded-xl border border-slate-200/60 shadow-xxs">
            <div className="flex items-center gap-2 text-slate-400 mb-1.5">
              <MessageSquare size={16} />
              <span className="text-xxs font-mono font-semibold uppercase tracking-wider">Forum Posts</span>
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.totalPosts || 12}</p>
          </div>

          <div className="bg-white p-4.5 rounded-xl border border-slate-200/60 shadow-xxs">
            <div className="flex items-center gap-2 text-slate-400 mb-1.5">
              <BookOpen size={16} />
              <span className="text-xxs font-mono font-semibold uppercase tracking-wider">Academic Guides</span>
            </div>
            <p className="text-2xl font-black text-slate-900">{stats.totalResources || 8}</p>
          </div>

          <div className="bg-white p-4.5 rounded-xl border border-slate-200/60 shadow-xxs">
            <div className="flex items-center gap-2 text-slate-400 mb-1.5">
              <Activity size={16} />
              <span className="text-xxs font-mono font-semibold uppercase tracking-wider">Clubs & Events</span>
            </div>
            <p className="text-2xl font-black text-slate-900">{(stats.activeEvents || 4) + 4}</p>
          </div>
        </div>
      </div>

      {/* Structured Details Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Column 1: AI & Moderation Shield */}
        <div className="md:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xxs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-lg ${theme.badgeBg} flex items-center justify-center ${theme.primaryText}`}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Gemini AI Safety Guard</h4>
              <p className="text-xs text-slate-400">Automatic real-time forum content scanning</p>
            </div>
          </div>
          
          <p className="text-xs text-slate-600 leading-relaxed">
            All forum submissions, comments, and shared academic files pass through a server-side **Gemini AI Safety Guard** using the <code>@google/genai</code> SDK. The model instantly analyzes text and flags academic dishonesty, severe profanity, or harassment.
          </p>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/50 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <CheckCircle size={14} className="text-emerald-500" />
              <span>Compliant Submissions</span>
            </div>
            <p className="text-slate-500 text-xxs pl-5 leading-relaxed">
              Approved post records are directly written to the SQLite datastore and rewarded with instant +5 Reputation points for positive student engagement.
            </p>
            
            <div className="flex items-center gap-1.5 font-bold text-slate-800 pt-1">
              <Activity size={14} className="text-rose-500 animate-pulse" />
              <span>Flagged Submissions</span>
            </div>
            <p className="text-slate-500 text-xxs pl-5 leading-relaxed">
              Inappropriate submissions are held, tagged as <code>flagged_ai</code>, and automatically forwarded to the moderator panel for manual review.
            </p>
          </div>
        </div>

        {/* Column 2: Architecture & Schema */}
        <div className="md:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xxs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-700`}>
                <Database size={20} />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">Database Engine</h4>
                <p className="text-xs text-slate-400">SQLite + Express REST Service</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Campus Connect uses a highly responsive relational SQLite datastore. Tables are modeled with foreign-key constraints to manage student profiles, community categories, and comment histories seamlessly.
            </p>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xxs font-mono text-slate-500 border-b border-slate-100 pb-1">
                <span>USERS TABLE</span>
                <span className="text-slate-400 font-semibold">Primary Key: id</span>
              </div>
              <div className="flex items-center justify-between text-xxs font-mono text-slate-500 border-b border-slate-100 pb-1">
                <span>POSTS TABLE</span>
                <span className="text-slate-400 font-semibold">Foreign Key: authorId</span>
              </div>
              <div className="flex items-center justify-between text-xxs font-mono text-slate-500 border-b border-slate-100 pb-1">
                <span>EVENTS TABLE</span>
                <span className="text-slate-400 font-semibold">Foreign Key: organizerId</span>
              </div>
              <div className="flex items-center justify-between text-xxs font-mono text-slate-500 border-b border-slate-100 pb-1">
                <span>REPORTS TABLE</span>
                <span className="text-slate-400 font-semibold">Primary Key: id</span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xxs text-slate-400 font-mono">
            <Cpu size={12} className="text-slate-500" />
            <span>EXPRESS REST ARCHITECTURE</span>
          </div>
        </div>

      </div>

      {/* Modular Platform Tech Highlights */}
      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/50">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Platform Highlights</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${theme.primary}`}></span>
              Role Permissions
            </p>
            <p className="text-slate-500 leading-relaxed text-xxs">
              Features are customized based on roles. Faculty manage academics; club leads direct hubs; students connect; administrators moderate content.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${theme.primary}`}></span>
              Dynamic Themes
            </p>
            <p className="text-slate-500 leading-relaxed text-xxs">
              Switch color modes instantly under User Settings to customize accent tones, backgrounds, and headers based on your aesthetic.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${theme.primary}`}></span>
              Academic Hub
            </p>
            <p className="text-slate-500 leading-relaxed text-xxs">
              Exchange files and review automatic study summaries compiled by Gemini AI on demand.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
