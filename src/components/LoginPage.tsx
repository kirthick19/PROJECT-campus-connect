import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { useTheme } from './ThemeContext';
import { 
  GraduationCap, 
  Shield, 
  BookOpen, 
  Award, 
  User as UserIcon, 
  Sparkles, 
  Mail, 
  FileText, 
  CheckCircle2, 
  Plus, 
  LogIn
} from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const { theme } = useTheme();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states for registering a new custom account
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [major, setMajor] = useState('');

  // Google SSO simulated state
  const [showGoogleSSO, setShowGoogleSSO] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('kirthickkanna19@gmail.com');
  const [googleNameInput, setGoogleNameInput] = useState('Kirthick Kanna');
  const [useCustomGoogle, setUseCustomGoogle] = useState(false);

  const handleGoogleLoginSubmit = async (selectedEmail: string, selectedName: string) => {
    setIsLoading(true);
    setError(null);
    setShowGoogleSSO(false);
    try {
      const avatars = [
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80'
      ];
      const randomAvatar = avatars[Math.floor(Math.random() * avatars.length)];
      
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: selectedName || 'Google User',
          email: selectedEmail,
          avatar: randomAvatar
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        setError(data.error || 'Failed to authenticate via Google.');
      }
    } catch (err) {
      console.error('Error logging in with Google:', err);
      setError('Google Sign-In connection failure.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/users')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setUsers(data);
        }
      })
      .catch((err) => console.error('Error fetching mock users for login:', err));
  }, []);

  const handlePersonaLogin = async (userId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        setError(data.error || 'Failed to switch to user');
      }
    } catch (err) {
      console.error('Error logging in:', err);
      setError('Connection failure. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim()) {
      setError('Username and email are required.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          role,
          major: major.trim() || 'Undeclared'
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        setError(data.error || 'Failed to create account.');
      }
    } catch (err) {
      console.error('Error registering:', err);
      setError('Connection failure. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleBadge = (userRole: string) => {
    switch (userRole) {
      case 'admin':
        return <span className="px-2.5 py-0.5 text-xxs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-full flex items-center gap-1"><Shield size={10} /> Admin</span>;
      case 'faculty':
        return <span className="px-2.5 py-0.5 text-xxs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full flex items-center gap-1"><BookOpen size={10} /> Faculty</span>;
      case 'club_lead':
        return <span className="px-2.5 py-0.5 text-xxs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full flex items-center gap-1"><Award size={10} /> Club Lead</span>;
      default:
        return <span className="px-2.5 py-0.5 text-xxs font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-full flex items-center gap-1"><UserIcon size={10} /> Student</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto">
        
        {/* Branding Header */}
        <div className="text-center mb-8">
          <div className={`mx-auto w-14 h-14 ${theme.primary} text-white rounded-2xl flex items-center justify-center shadow-lg mb-4 transform hover:rotate-6 transition-all duration-300`}>
            <GraduationCap size={32} />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
            Campus Connect
          </h2>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            The secure university intranet for forum discussions, academic notes sharing, RSVP clubs, and student collaboration.
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl shadow-xs">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-semibold text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200/60 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          
          {/* Left Column: Quick Persona Login Grid */}
          <div className="p-6 sm:p-8 md:col-span-7 bg-white border-r border-slate-100">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Demo Personas</h3>
                <p className="text-xs text-slate-400 mt-0.5">Pick an pre-seeded profile to check permissions immediately.</p>
              </div>
              <span className={`px-2 py-0.5 text-xxs font-mono uppercase tracking-wider ${theme.badgeBg} ${theme.badgeText} rounded-md font-semibold`}>
                Instant
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[440px] overflow-y-auto pr-1">
              {users.map((u) => (
                <button
                  id={`login-persona-${u.id}`}
                  key={u.id}
                  onClick={() => !isLoading && handlePersonaLogin(u.id)}
                  disabled={isLoading}
                  className="group relative p-3.5 bg-slate-50/60 hover:bg-white border border-slate-200/60 hover:border-slate-300 rounded-xl text-left transition duration-200 hover:shadow-md flex flex-col justify-between h-[135px] cursor-pointer"
                >
                  <div className="flex items-start gap-2.5">
                    <img
                      src={u.avatar}
                      alt={u.username}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200/80 group-hover:scale-105 transition-transform duration-200"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate group-hover:text-slate-900">{u.username}</p>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">{u.major}</p>
                    </div>
                  </div>
                  
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between w-full">
                    {getRoleBadge(u.role)}
                    <span className="text-[10px] font-mono text-slate-400 group-hover:text-slate-500 flex items-center gap-1">
                      <Sparkles size={10} className="text-amber-500 fill-amber-500" />
                      {u.points} pts
                    </span>
                  </div>

                  {/* Highlight on hover */}
                  <div className={`absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity`}>
                    <LogIn size={14} className={theme.primaryText} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Custom Account Sign In / Sign Up */}
          <div className="p-6 sm:p-8 md:col-span-5 bg-slate-50/50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-3 mb-5">
                <button 
                  onClick={() => setIsRegistering(false)}
                  className={`text-sm font-bold pb-2 border-b-2 transition duration-200 cursor-pointer ${!isRegistering ? `border-slate-900 text-slate-900` : 'border-transparent text-slate-400'}`}
                >
                  Access Code
                </button>
                <button 
                  onClick={() => setIsRegistering(true)}
                  className={`text-sm font-bold pb-2 border-b-2 transition duration-200 cursor-pointer ${isRegistering ? `border-slate-900 text-slate-900` : 'border-transparent text-slate-400'}`}
                >
                  New Account
                </button>
              </div>

              {!isRegistering ? (
                /* Standard Sign In */
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Log in with your Google account or any registered student/faculty email address.
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowGoogleSSO(true)}
                    className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl shadow-xs font-semibold text-slate-700 text-xs flex items-center justify-center gap-2.5 transition duration-150 cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  <div className="flex items-center gap-3 py-1">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or use access code</span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                  
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    // Match by first demo user of that role for demo ease
                    const emailInput = (e.currentTarget.elements.namedItem('email') as HTMLInputElement).value;
                    const matched = users.find(u => u.email.toLowerCase() === emailInput.toLowerCase().trim());
                    if (matched) {
                      handlePersonaLogin(matched.id);
                    } else if (emailInput.trim()) {
                      setError('No user matches this email. Register a new account under the "New Account" tab.');
                    } else {
                      setError('Please enter your email.');
                    }
                  }}>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1">Campus Email</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                            <Mail size={14} />
                          </span>
                          <input
                            type="email"
                            name="email"
                            placeholder="student@college.edu"
                            required
                            className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-xxs"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isLoading}
                        className={`w-full py-2.5 px-4 text-xs font-bold text-white rounded-lg shadow-sm transition duration-150 cursor-pointer ${theme.primary} ${theme.primaryHover} flex items-center justify-center gap-1.5`}
                      >
                        {isLoading ? 'Authenticating...' : 'Sign In'}
                        <LogIn size={13} />
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                /* Dynamic Custom Registration */
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setShowGoogleSSO(true)}
                    className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl shadow-xs font-semibold text-slate-700 text-xs flex items-center justify-center gap-2.5 transition duration-150 cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>Sign Up with Google</span>
                  </button>

                  <div className="flex items-center gap-3 py-1">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or register manually</span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>

                  <form onSubmit={handleCustomRegister} className="space-y-3">
                    <div>
                      <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1">Full Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Liam Johnson"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-xxs"
                      />
                    </div>

                    <div>
                      <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1">University Email</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <Mail size={13} />
                        </span>
                        <input
                          type="email"
                          placeholder="username@college.edu"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-xxs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1">Select Role</label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value as UserRole)}
                          className="w-full px-2 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-xxs cursor-pointer"
                        >
                          <option value="student">Student</option>
                          <option value="club_lead">Club Lead</option>
                          <option value="faculty">Faculty</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xxs font-bold text-slate-500 uppercase tracking-wider mb-1">Major / Dept</label>
                        <input
                          type="text"
                          placeholder="e.g. Physics"
                          value={major}
                          onChange={(e) => setMajor(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-xxs"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className={`w-full mt-2 py-2.5 px-4 text-xs font-bold text-white rounded-lg shadow-sm transition duration-150 cursor-pointer ${theme.primary} ${theme.primaryHover} flex items-center justify-center gap-1.5`}
                    >
                      <Plus size={14} />
                      {isLoading ? 'Creating Account...' : 'Create Account'}
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Micro Credit Indicator */}
            <div className="mt-6 pt-4 border-t border-slate-200/60 text-center">
              <span className="text-[10px] text-slate-400 font-mono tracking-wide uppercase flex items-center justify-center gap-1">
                <CheckCircle2 size={10} className="text-emerald-500" />
                SQLITE SECURED PORTAL
              </span>
            </div>

          </div>

        </div>

      </div>

      {/* Google Accounts Chooser SSO Modal */}
      {showGoogleSSO && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full overflow-hidden p-6 relative animate-in fade-in zoom-in duration-200">
            
            {/* Google Brand Header */}
            <div className="text-center mb-6">
              <div className="flex justify-center gap-0.5 text-lg font-bold font-sans tracking-tight mb-2 select-none">
                <span className="text-blue-500">G</span>
                <span className="text-red-500">o</span>
                <span className="text-yellow-500">o</span>
                <span className="text-blue-500">g</span>
                <span className="text-green-500">l</span>
                <span className="text-red-500">e</span>
              </div>
              <h3 className="text-base font-semibold text-slate-900">Choose an account</h3>
              <p className="text-xs text-slate-500 mt-1">to continue to <strong className="text-slate-800">Campus Connect</strong></p>
            </div>

            {/* Profile Chooser Options */}
            {!useCustomGoogle ? (
              <div className="space-y-2.5">
                {/* Default User Account Row */}
                <button
                  id="google-sso-default"
                  onClick={() => handleGoogleLoginSubmit(googleEmailInput, googleNameInput)}
                  className="w-full p-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-left transition duration-150 flex items-center gap-3 cursor-pointer group"
                >
                  <img
                    src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"
                    alt="Default Google Avatar"
                    className="w-10 h-10 rounded-full border border-slate-300"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 group-hover:text-blue-600 truncate">{googleNameInput}</p>
                    <p className="text-[11px] text-slate-500 truncate">{googleEmailInput}</p>
                  </div>
                  <span className="text-[9px] px-1.5 py-0.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-md font-bold shrink-0">
                    Active
                  </span>
                </button>

                {/* Another Account Button */}
                <button
                  id="google-sso-custom-toggle"
                  onClick={() => setUseCustomGoogle(true)}
                  className="w-full p-3 hover:bg-slate-50 border border-dashed border-slate-300 rounded-xl text-left transition duration-150 flex items-center gap-3 cursor-pointer text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200 shrink-0">
                    <Plus size={16} />
                  </div>
                  <span>Use another Google account</span>
                </button>
              </div>
            ) : (
              /* Custom Google SSO Form */
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Google Full Name</label>
                    <input
                      id="google-sso-custom-name"
                      type="text"
                      placeholder="e.g. Kirthick Kanna"
                      value={googleNameInput}
                      onChange={(e) => setGoogleNameInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-xxs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Google Email Address</label>
                    <input
                      id="google-sso-custom-email"
                      type="email"
                      placeholder="kirthickkanna19@gmail.com"
                      value={googleEmailInput}
                      onChange={(e) => setGoogleEmailInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 shadow-xxs"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setUseCustomGoogle(false)}
                    className="flex-1 py-2 border border-slate-200 text-xs font-semibold text-slate-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => handleGoogleLoginSubmit(googleEmailInput, googleNameInput)}
                    disabled={!googleEmailInput.trim() || !googleNameInput.trim()}
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white rounded-lg transition shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* Disclaimer policy */}
            <div className="mt-5 pt-3 border-t border-slate-100 text-center">
              <p className="text-[10px] text-slate-400 leading-relaxed">
                To continue, Google will share your profile name, university email, and avatar photo with Campus Connect. See the University Privacy Policy.
              </p>
              
              <button
                id="google-sso-cancel"
                onClick={() => {
                  setShowGoogleSSO(false);
                  setUseCustomGoogle(false);
                }}
                className="mt-3.5 text-xs text-slate-400 hover:text-slate-600 underline cursor-pointer"
              >
                Cancel Sign In
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
