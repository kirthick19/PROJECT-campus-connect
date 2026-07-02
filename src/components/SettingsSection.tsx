import React, { useState } from 'react';
import { User } from '../types';
import { useTheme, THEMES } from './ThemeContext';
import { 
  Settings, 
  User as UserIcon, 
  Palette, 
  Bell, 
  LogOut, 
  Check, 
  Save, 
  Sparkles,
  Info,
  Shield,
  BookOpen,
  Award
} from 'lucide-react';

interface SettingsSectionProps {
  currentUser: User | null;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
}

export default function SettingsSection({ currentUser, onUserUpdated, onLogout }: SettingsSectionProps) {
  const { theme, setThemeById } = useTheme();
  
  // Profile form states
  const [username, setUsername] = useState(currentUser?.username || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [major, setMajor] = useState(currentUser?.major || '');
  
  // Notification states
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [instantRep, setInstantRep] = useState(true);
  
  // UI states
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim()) {
      setErrorMsg('Username and email are required');
      return;
    }

    setIsSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          major: major.trim()
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to update profile');
      }

      const updatedUser = await res.json();
      onUserUpdated(updatedUser);
      setSuccessMsg('Your campus profile was successfully updated!');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Could not save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoutClick = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      onLogout();
    } catch (err) {
      console.error('Error logging out:', err);
      onLogout(); // Fallback to client-only logout anyway
    }
  };

  const getRoleIcon = (role?: string) => {
    switch (role) {
      case 'admin':
        return <Shield size={16} className="text-rose-500" />;
      case 'faculty':
        return <BookOpen size={16} className="text-amber-500" />;
      case 'club_lead':
        return <Award size={16} className="text-indigo-500" />;
      default:
        return <UserIcon size={16} className="text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-2 animate-fade-in">
      
      {/* Messages */}
      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl shadow-xxs">
          <p className="text-xs font-bold text-emerald-800">{successMsg}</p>
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-xl shadow-xxs">
          <p className="text-xs font-bold text-rose-800">{errorMsg}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column: Theme Picker & Customizations */}
        <div className="md:col-span-5 space-y-6">
          
          {/* Theme Palette Chooser */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xxs">
            <div className="flex items-center gap-2 mb-4">
              <Palette size={18} className={theme.primaryText} />
              <h4 className="text-sm font-extrabold text-slate-900 tracking-tight">University Branding Theme</h4>
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Select your favorite campus atmosphere. This instantly alters accents, headers, button colors, and icons.
            </p>

            <div className="grid grid-cols-2 gap-2">
              {THEMES.map((t) => {
                const isSelected = t.id === theme.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setThemeById(t.id)}
                    className={`p-3.5 rounded-xl border text-left transition relative flex flex-col justify-between h-[85px] cursor-pointer ${
                      isSelected 
                        ? `${t.accentBorder} ${t.accentBg} ring-1 ring-slate-950/20` 
                        : 'border-slate-200 hover:border-slate-300 bg-slate-50/40 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span 
                          className="w-3.5 h-3.5 rounded-full border border-white shrink-0 shadow-xxs" 
                          style={{ backgroundColor: t.colorCode }}
                        />
                        <span className="text-xs font-bold text-slate-800 truncate">{t.name}</span>
                      </div>
                    </div>

                    {/* Miniature mockup highlight bar */}
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full w-2/3 ${t.primary}`} />
                    </div>

                    {isSelected && (
                      <div className={`absolute top-2 right-2 w-4 h-4 rounded-full ${t.primary} text-white flex items-center justify-center`}>
                        <Check size={10} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* User Stats Card */}
          {currentUser && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xxs space-y-4">
              <div className="flex items-center gap-3">
                <img 
                  src={currentUser.avatar} 
                  alt={currentUser.username} 
                  className="w-12 h-12 rounded-full object-cover border border-slate-200"
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{currentUser.username}</h4>
                  <p className="text-xxs text-slate-400 font-mono flex items-center gap-1 uppercase tracking-wide">
                    {getRoleIcon(currentUser.role)}
                    {currentUser.role}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/40 text-center">
                <div>
                  <span className="block text-[10px] text-slate-400 font-mono uppercase">Reputation</span>
                  <span className="text-base font-black text-slate-800 flex items-center justify-center gap-1 mt-0.5">
                    <Sparkles size={14} className="text-amber-500 fill-amber-500" />
                    {currentUser.points}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-mono uppercase">Joined</span>
                  <span className="text-xs font-bold text-slate-700 block mt-1">
                    {new Date(currentUser.joinedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>

              <button
                id="btn-logout"
                onClick={handleLogoutClick}
                className="w-full py-2 px-3 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut size={13} />
                <span>Sign Out of Intranet</span>
              </button>
            </div>
          )}

        </div>

        {/* Right Column: Profile Form & Notification Toggles */}
        <div className="md:col-span-7 space-y-6">
          
          {/* Profile Edit Form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xxs">
            <div className="flex items-center gap-2 mb-4">
              <UserIcon size={18} className={theme.primaryText} />
              <h4 className="text-sm font-extrabold text-slate-900 tracking-tight">University Profile Settings</h4>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Registered Name</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-slate-950 focus:border-slate-950 shadow-xxs"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Major / Department</label>
                  <input
                    type="text"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-slate-950 focus:border-slate-950 shadow-xxs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1.5">University Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-slate-950 focus:border-slate-950 shadow-xxs"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className={`py-2 px-4 text-xs font-bold text-white rounded-lg shadow-sm transition duration-150 flex items-center gap-1.5 cursor-pointer ${theme.primary} ${theme.primaryHover}`}
                >
                  <Save size={13} />
                  {isSaving ? 'Saving...' : 'Save Profile Details'}
                </button>
              </div>
            </form>
          </div>

          {/* Preferences and Simulation Controls */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xxs">
            <div className="flex items-center gap-2 mb-4">
              <Bell size={18} className={theme.primaryText} />
              <h4 className="text-sm font-extrabold text-slate-900 tracking-tight">Notification & Simulation</h4>
            </div>

            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="max-w-md">
                  <h5 className="text-xs font-bold text-slate-800">Email Digest Digests</h5>
                  <p className="text-xxs text-slate-400 mt-0.5">Receive weekly newsletters of highly rated student study guides and major club announcements.</p>
                </div>
                <button
                  onClick={() => setEmailAlerts(!emailAlerts)}
                  className={`w-9 h-5 rounded-full p-0.5 transition duration-200 focus:outline-none relative ${emailAlerts ? theme.primary : 'bg-slate-200'}`}
                >
                  <span className={`block w-4 h-4 rounded-full bg-white shadow-xs transform transition duration-200 ${emailAlerts ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 pt-3 border-t border-slate-100">
                <div className="max-w-md">
                  <h5 className="text-xs font-bold text-slate-800">Real-time Reputation Alerts</h5>
                  <p className="text-xxs text-slate-400 mt-0.5">Flash gold sparkles on the header bar whenever another student upvotes your notes or replies to your questions.</p>
                </div>
                <button
                  onClick={() => setInstantRep(!instantRep)}
                  className={`w-9 h-5 rounded-full p-0.5 transition duration-200 focus:outline-none relative ${instantRep ? theme.primary : 'bg-slate-200'}`}
                >
                  <span className={`block w-4 h-4 rounded-full bg-white shadow-xs transform transition duration-200 ${instantRep ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
