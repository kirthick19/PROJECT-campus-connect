import React, { useEffect, useState } from 'react';
import { Group, User } from '../types';
import { 
  Users, 
  Plus, 
  Sparkles, 
  X, 
  Loader2,
  Code,
  Compass,
  Crown,
  Cpu,
  BookOpen,
  Check,
  Megaphone
} from 'lucide-react';

interface GroupsSectionProps {
  currentUser: User | null;
}

export default function GroupsSection({ currentUser }: GroupsSectionProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  // Create group state
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Academic');
  const [bannerColor, setBannerColor] = useState('indigo');
  const [icon, setIcon] = useState('Code');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchGroups();
  }, [currentUser]);

  const fetchGroups = () => {
    setLoading(true);
    fetch('/api/groups')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setGroups(data);
        }
      })
      .catch((err) => console.error('Error fetching groups:', err))
      .finally(() => setLoading(false));
  };

  const handleJoinToggle = async (groupId: number) => {
    if (!currentUser) return;

    // Optimistic UI updates
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId) {
          const wasMember = g.isMember === 1;
          return {
            ...g,
            isMember: wasMember ? 0 : 1,
            memberCount: wasMember ? g.memberCount - 1 : g.memberCount + 1,
          };
        }
        return g;
      })
    );

    try {
      await fetch(`/api/groups/${groupId}/join`, {
        method: 'POST',
      });
    } catch (err) {
      console.error('Error joining group:', err);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim() || !category) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          category,
          bannerColor,
          icon,
        }),
      });

      if (res.ok) {
        setName('');
        setDescription('');
        setIsOpen(false);
        fetchGroups();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to create group');
      }
    } catch (err) {
      console.error('Error creating group:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to render Lucide icon from string mapping
  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'Code':
        return <Code size={20} />;
      case 'Compass':
        return <Compass size={20} />;
      case 'Crown':
        return <Crown size={20} />;
      case 'Cpu':
        return <Cpu size={20} />;
      default:
        return <Users size={20} />;
    }
  };

  const getBannerStyles = (color: string) => {
    switch (color) {
      case 'indigo':
        return 'bg-gradient-to-r from-indigo-500 to-blue-600 text-white shadow-indigo-100';
      case 'emerald':
        return 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-emerald-100';
      case 'amber':
        return 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-amber-100';
      case 'violet':
        return 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-violet-100';
      default:
        return 'bg-gradient-to-r from-slate-600 to-slate-800 text-white shadow-slate-100';
    }
  };

  return (
    <div className="py-6" id="groups-section">
      
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="text-slate-800" size={22} />
            <span>Campus Clubs & Interest Hubs</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Connect with active communities, university departments, and local hobby clubs.</p>
        </div>

        {currentUser && (
          <button
            id="btn-trigger-propose-club"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg transition duration-150 cursor-pointer shadow-xs text-sm"
          >
            <Plus size={16} />
            <span>Launch New Club</span>
          </button>
        )}
      </div>

      {/* CREATE CLUB MODAL */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto animate-scaleIn">
            <button
              id="btn-close-club-modal"
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>
            <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
              <Sparkles className="text-indigo-500" size={20} />
              <span>Launch a Campus Club / Hub</span>
            </h3>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Club Name</label>
                <input
                  id="club-name-input"
                  type="text"
                  placeholder="e.g. Photography Association or Esports Varsity"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Mission / Description</label>
                <textarea
                  id="club-desc-input"
                  placeholder="Outline the purpose, weekly meetup times, and who can join this interest group..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  required
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Category</label>
                  <select
                    id="club-cat-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  >
                    <option value="Academic">Academic / Research</option>
                    <option value="Sports">Sports & Athletics</option>
                    <option value="Arts">Arts & Media</option>
                    <option value="Social">Social / Volunteering</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Representative Icon</label>
                  <select
                    id="club-icon-input"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  >
                    <option value="Code">Coding Code (ACM)</option>
                    <option value="Compass">Compass (Outdoors)</option>
                    <option value="Crown">Crown (Chess)</option>
                    <option value="Cpu">CPU Tech (AI Group)</option>
                    <option value="Users">Multi-user (Social)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Banner Styling Profile</label>
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { value: 'indigo', label: 'Indigo' },
                    { value: 'emerald', label: 'Emerald' },
                    { value: 'amber', label: 'Amber' },
                    { value: 'violet', label: 'Violet' },
                    { value: 'slate', label: 'Slate' },
                  ].map((col) => (
                    <button
                      id={`btn-theme-${col.value}`}
                      key={col.value}
                      type="button"
                      onClick={() => setBannerColor(col.value)}
                      className={`py-2 text-xxs font-bold border rounded-lg uppercase tracking-wider cursor-pointer ${
                        bannerColor === col.value
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {col.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  id="btn-cancel-club"
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-sm rounded-lg hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-club"
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                  <span>Propose Club</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLUBS GRID */}
      {loading && (
        <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center gap-2">
          <Loader2 className="animate-spin text-slate-800" size={32} />
          <span>Cataloguing registered campus student hubs...</span>
        </div>
      )}

      {!loading && groups.length === 0 && (
        <div className="bg-white p-16 text-center rounded-xl border border-slate-200">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <Megaphone size={20} />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">No campus clubs available</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Be the first to launch a new student interest group or department community hub!</p>
        </div>
      )}

      {!loading && groups.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {groups.map((g) => {
            const isMemberActive = g.isMember === 1;

            return (
              <div
                id={`club-card-${g.id}`}
                key={g.id}
                className="bg-white rounded-xl border border-slate-200/80 hover:border-slate-300 hover:shadow-xs transition duration-200 overflow-hidden flex flex-col h-full shadow-xxs"
              >
                {/* Banner */}
                <div className={`p-5 relative overflow-hidden shrink-0 h-28 flex flex-col justify-end ${getBannerStyles(g.bannerColor)}`}>
                  {/* Decorative background circle */}
                  <div className="absolute right-[-20px] bottom-[-20px] w-28 h-28 rounded-full bg-white/10 shrink-0"></div>
                  
                  <div className="relative z-10 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/20 shrink-0">
                      {renderIcon(g.icon)}
                    </div>
                    <div>
                      <span className="px-2 py-0.5 text-xxs font-bold uppercase tracking-wider bg-white/25 text-white border border-white/20 rounded-md">
                        {g.category}
                      </span>
                      <h4 className="font-bold text-white text-lg tracking-tight mt-1 leading-snug">{g.name}</h4>
                    </div>
                  </div>
                </div>

                {/* Body Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-slate-600 text-xs leading-relaxed">{g.description}</p>
                    <div className="flex items-center gap-4 mt-4 font-mono text-xxs text-slate-400">
                      <span>Organized by: <strong className="text-slate-600">{g.creatorName}</strong></span>
                      <span>Joined: <strong className="text-slate-600">{g.memberCount} members</strong></span>
                    </div>
                  </div>

                  {/* Actions */}
                  {currentUser && (
                    <div className="mt-5 border-t border-slate-100 pt-4 flex justify-end">
                      <button
                        id={`btn-join-club-${g.id}`}
                        onClick={() => handleJoinToggle(g.id)}
                        className={`py-1.5 px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xxs transition-all border ${
                          isMemberActive
                            ? 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                            : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isMemberActive ? <Check size={14} /> : <Plus size={14} />}
                        <span>{isMemberActive ? 'Joined Member' : 'Join Club'}</span>
                      </button>
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
