import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import FeedSection from './components/FeedSection';
import EventsSection from './components/EventsSection';
import GroupsSection from './components/GroupsSection';
import PollsSection from './components/PollsSection';
import ResourcesSection from './components/ResourcesSection';
import ModerationSection from './components/ModerationSection';
import LoginPage from './components/LoginPage';
import AboutSection from './components/AboutSection';
import SettingsSection from './components/SettingsSection';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { User } from './types';
import { Sparkles, GraduationCap } from 'lucide-react';

function MainApp() {
  const { theme } = useTheme();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeSection, setActiveSection] = useState<string>('forum');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch currently authenticated demo user
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Not logged in');
        return res.json();
      })
      .then((data) => {
        if (data && data.user) {
          setCurrentUser(data.user);
        } else if (data && data.id) {
          setCurrentUser(data);
        }
      })
      .catch((err) => {
        console.warn('No active session, prompt user to log in:', err);
        setCurrentUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleUserSwitched = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveSection('forum');
  };

  const renderActiveSection = () => {
    switch (activeSection) {
      case 'events':
        return <EventsSection currentUser={currentUser} />;
      case 'groups':
        return <GroupsSection currentUser={currentUser} />;
      case 'polls':
        return <PollsSection currentUser={currentUser} />;
      case 'resources':
        return <ResourcesSection currentUser={currentUser} />;
      case 'moderation':
        return <ModerationSection currentUser={currentUser} />;
      case 'about':
        return <AboutSection />;
      case 'settings':
        return (
          <SettingsSection 
            currentUser={currentUser} 
            onUserUpdated={handleUserSwitched} 
            onLogout={handleLogout} 
          />
        );
      case 'forum':
      default:
        return <FeedSection currentUser={currentUser} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-mono text-sm text-slate-500">
        <GraduationCap className="animate-bounce text-slate-800 mb-2" size={40} />
        <span>Booting Campus Intranet Core...</span>
      </div>
    );
  }

  // If not logged in, show the styled university access portal
  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleUserSwitched} />;
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between text-slate-800 font-sans selection:bg-slate-900 selection:text-white">
      
      {/* HEADER SECTION */}
      <Header
        currentUser={currentUser}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        onUserSwitched={handleUserSwitched}
      />

      {/* CORE CAMPUS INTERACTION AREA */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        
        {/* Welcome Notice Alert bar with theme-matched color gradients */}
        <div className={`bg-gradient-to-r ${theme.bgGradient} text-white rounded-xl p-4.5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm border border-white/5`}>
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <GraduationCap size={22} className="text-slate-100" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight">Welcome to Campus Connect!</h3>
              <p className="text-xs text-slate-300 mt-0.5 max-w-2xl leading-relaxed">
                Experience a complete college forum with interactive RSVP events, student polls, clubs joining, faculty note-sharing, and <strong>Gemini AI safety shields & automatic study summarizes</strong>.
              </p>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-lg text-xxs font-mono border border-white/5 font-semibold text-slate-100 uppercase tracking-wide">
            <Sparkles size={12} className="text-amber-400 fill-amber-400" />
            <span>AI Studio Sandbox</span>
          </div>
        </div>

        {/* Dynamic Section Contents */}
        <div className="transition-all duration-300">
          {renderActiveSection()}
        </div>

      </main>

      {/* COMPACT CLEAN FOOTER */}
      <footer className="bg-white border-t border-slate-200/80 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-slate-400 text-xxs font-mono space-y-2">
          <p>CAMPUS CONNECT PLATFORM • POWERED BY SQLITE + EXPRESS + GEMINI AI</p>
          <p className="text-slate-300">Designed with modern, high-contrast, minimal Swiss layout standards. All rights reserved.</p>
        </div>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}
