import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { UserCheck, Shield, BookOpen, Award, User as UserIcon } from 'lucide-react';

interface RoleSwitcherProps {
  currentUser: User | null;
  onUserSwitched: (user: User) => void;
}

export default function RoleSwitcher({ currentUser, onUserSwitched }: RoleSwitcherProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/users')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setUsers(data);
        }
      })
      .catch((err) => console.error('Error fetching mock users:', err));
  }, [currentUser]);

  const handleSwitch = async (userId: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        onUserSwitched(data.user);
        setIsOpen(false);
      }
    } catch (err) {
      console.error('Error switching user session:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <span className="px-2 py-0.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-full flex items-center gap-1"><Shield size={12} /> Admin</span>;
      case 'faculty':
        return <span className="px-2 py-0.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full flex items-center gap-1"><BookOpen size={12} /> Faculty</span>;
      case 'club_lead':
        return <span className="px-2 py-0.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full flex items-center gap-1"><Award size={12} /> Club Lead</span>;
      default:
        return <span className="px-2 py-0.5 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-full flex items-center gap-1"><UserIcon size={12} /> Student</span>;
    }
  };

  return (
    <div className="relative z-50">
      <button
        id="btn-role-switcher"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-sm border border-slate-200 transition duration-150 shadow-sm cursor-pointer"
      >
        <UserCheck size={16} className="text-slate-600" />
        <span>View as: <strong>{currentUser?.username || 'Guest'}</strong></span>
        <span className="text-xs bg-slate-300 text-slate-700 px-1.5 py-0.5 rounded-md font-mono uppercase tracking-wider">{currentUser?.role}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-100 py-2 text-slate-800 transition duration-200 divide-y divide-slate-100">
          <div className="px-4 py-2">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Simulate Campus Personas</p>
            <p className="text-xxs text-slate-400 mt-0.5">Switch profiles to demo role-specific dashboards, forums, and tools.</p>
          </div>
          <div className="py-1 max-h-80 overflow-y-auto">
            {users.map((u) => (
              <button
                id={`user-select-${u.id}`}
                key={u.id}
                onClick={() => !loading && handleSwitch(u.id)}
                className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-50 transition text-left cursor-pointer ${
                  currentUser?.id === u.id ? 'bg-slate-50/70 border-l-4 border-slate-800' : ''
                }`}
              >
                <img
                  src={u.avatar}
                  alt={u.username}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">{u.username}</p>
                    {getRoleBadge(u.role)}
                  </div>
                  <p className="text-xs text-slate-500 truncate">{u.major}</p>
                  <p className="text-xxs text-slate-400 font-mono mt-0.5">Reputation: {u.points} pts</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
