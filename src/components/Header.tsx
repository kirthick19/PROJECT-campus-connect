import React from 'react';
import { User, UserRole } from '../types';
import RoleSwitcher from './RoleSwitcher';
import { useTheme, THEMES } from './ThemeContext';
import { 
  MessageSquare, 
  Calendar, 
  Users, 
  BarChart3, 
  BookOpen, 
  ShieldCheck, 
  Sparkles,
  School,
  Info,
  Settings,
  Paintbrush
} from 'lucide-react';

interface HeaderProps {
  currentUser: User | null;
  activeSection: string;
  setActiveSection: (section: string) => void;
  onUserSwitched: (user: User) => void;
}

export default function Header({ 
  currentUser, 
  activeSection, 
  setActiveSection, 
  onUserSwitched 
}: HeaderProps) {
  const { theme, setThemeById } = useTheme();
  
  const navigationItems = [
    { id: 'forum', name: 'Forum Feed', icon: <MessageSquare size={15} /> },
    { id: 'events', name: 'Events RSVP', icon: <Calendar size={15} /> },
    { id: 'groups', name: 'Hubs & Clubs', icon: <Users size={15} /> },
    { id: 'polls', name: 'Student Polls', icon: <BarChart3 size={15} /> },
    { id: 'resources', name: 'Academic Hub', icon: <BookOpen size={15} /> },
    { id: 'about', name: 'About', icon: <Info size={15} /> },
    { id: 'settings', name: 'Settings', icon: <Settings size={15} /> },
  ];

  return (
    <header id="app-header" className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs backdrop-blur-md bg-white/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ROW 1: Branding, Theme Dot Tray, and Role Control */}
        <div className="flex items-center justify-between py-3.5 border-b border-slate-100">
          
          {/* Logo & Branding */}
          <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => setActiveSection('forum')}>
            <div className={`w-9 h-9 ${theme.primary} text-white rounded-xl flex items-center justify-center shadow-md font-sans transition-all duration-300 transform hover:scale-105`}>
              <School size={20} className="text-slate-100" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-950 tracking-tight flex items-center gap-1.5 leading-none mb-1">
                Campus Connect
              </h1>
              <p className="text-[9px] text-slate-400 font-mono tracking-wider uppercase">University Portal</p>
            </div>
          </div>

          {/* Quick Theme Dot Tray (Desktop view) */}
          <div className="hidden md:flex items-center gap-2">
            <div className="flex items-center gap-1.5 border border-slate-200/60 bg-slate-50/70 py-1.5 px-3 rounded-full shadow-xxs">
              <Paintbrush size={11} className="text-slate-400" />
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mr-1 select-none">Branding Theme</span>
              <div className="flex items-center gap-1.5">
                {THEMES.map((t) => (
                  <button
                    id={`theme-dot-${t.id}`}
                    key={t.id}
                    onClick={() => setThemeById(t.id)}
                    title={`Switch to ${t.name}`}
                    className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-all duration-150 hover:scale-125 ${
                      theme.id === t.id 
                        ? 'ring-2 ring-slate-800 ring-offset-1 border border-white' 
                        : 'border border-slate-300'
                    }`}
                    style={{ backgroundColor: t.colorCode }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Profile Switcher & Points */}
          <div className="flex items-center gap-3">
            {currentUser && (
              <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-amber-50 border border-amber-200/60 rounded-lg text-amber-800 text-xs font-mono shadow-xxs">
                <Sparkles size={12} className="text-amber-500 fill-amber-400 animate-pulse" />
                <span>{currentUser.points} pts</span>
              </div>
            )}
            
            <RoleSwitcher currentUser={currentUser} onUserSwitched={onUserSwitched} />
          </div>

        </div>

        {/* ROW 2: Pristine Navigation Ribbon - perfectly spaced to prevent overlap */}
        <div className="flex items-center justify-between py-2 overflow-x-auto no-scrollbar scroll-smooth">
          <nav className="flex space-x-1.5 min-w-max" aria-label="Global">
            {navigationItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  id={`nav-tab-${item.id}`}
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
                    isActive 
                      ? `${theme.primary} text-white shadow-sm font-bold` 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </button>
              );
            })}
            
            {/* Moderation Link (Styled distinctively as a Security panel) */}
            <button
              id="nav-tab-moderation"
              onClick={() => setActiveSection('moderation')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
                activeSection === 'moderation'
                  ? 'bg-rose-900 text-white shadow-sm font-bold'
                  : 'text-rose-600 hover:bg-rose-50 hover:text-rose-700'
              }`}
            >
              <ShieldCheck size={16} />
              <span>Mod Panel</span>
              {currentUser?.role === 'admin' && (
                <span className="w-2.5 h-2.5 bg-rose-500 border border-white rounded-full animate-pulse shrink-0"></span>
              )}
            </button>
          </nav>

          {/* Fallback inline mobile theme trigger */}
          <div className="md:hidden flex items-center shrink-0 ml-4 border-l border-slate-100 pl-3">
            <select
              value={theme.id}
              onChange={(e) => setThemeById(e.currentTarget.value)}
              className="text-xxs font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-1.5 py-1 focus:outline-none"
            >
              {THEMES.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

      </div>
    </header>
  );
}
