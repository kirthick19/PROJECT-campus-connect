import React, { useEffect, useState } from 'react';
import { Poll, User } from '../types';
import { 
  BarChart3, 
  Plus, 
  Sparkles, 
  X, 
  Loader2,
  Clock,
  CheckCircle,
  TrendingUp,
  Megaphone
} from 'lucide-react';

interface PollsSectionProps {
  currentUser: User | null;
}

export default function PollsSection({ currentUser }: PollsSectionProps) {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);

  // Create poll state
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [category, setCategory] = useState('Campus Policies');
  const [daysActive, setDaysActive] = useState('7');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPolls();
  }, [currentUser]);

  const fetchPolls = () => {
    setLoading(true);
    fetch('/api/polls')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setPolls(data);
        }
      })
      .catch((err) => console.error('Error fetching polls:', err))
      .finally(() => setLoading(false));
  };

  const handleVote = async (pollId: number, optionIndex: number) => {
    if (!currentUser) return;

    // Optimistic local UI updates
    setPolls((prev) =>
      prev.map((p) => {
        if (p.id === pollId) {
          const distribution = [...p.voteDistribution];
          let totalVotesDelta = 0;

          // If they voted before, reduce count for old selection
          if (p.myVoteIndex !== null) {
            distribution[p.myVoteIndex] = Math.max(0, distribution[p.myVoteIndex] - 1);
          } else {
            totalVotesDelta = 1;
          }

          distribution[optionIndex] += 1;

          return {
            ...p,
            myVoteIndex: optionIndex,
            totalVotes: p.totalVotes + totalVotesDelta,
            voteDistribution: distribution,
          };
        }
        return p;
      })
    );

    try {
      const res = await fetch(`/api/polls/${pollId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionIndex }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to register vote');
        fetchPolls(); // Revert back
      }
    } catch (err) {
      console.error('Error submitting vote:', err);
      fetchPolls(); // Revert back
    }
  };

  const handleAddOption = () => {
    if (options.length < 6) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, idx) => idx !== index));
    }
  };

  const handleOptionChange = (index: number, val: string) => {
    const updated = [...options];
    updated[index] = val;
    setOptions(updated);
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const filteredOptions = options.map((o) => o.trim()).filter((o) => o !== '');
    if (!question.trim() || filteredOptions.length < 2) {
      alert('Question and at least 2 non-empty options are required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          options: filteredOptions,
          category,
          daysActive: Number(daysActive),
        }),
      });

      if (res.ok) {
        setQuestion('');
        setOptions(['', '']);
        setCategory('Campus Policies');
        setIsOpen(false);
        fetchPolls();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to create poll');
      }
    } catch (err) {
      console.error('Error creating poll:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatExpiryDate = (isoString: string) => {
    const expiry = new Date(isoString);
    const now = new Date();
    const diffMs = expiry.getTime() - now.getTime();
    
    if (diffMs <= 0) return 'Expired';
    
    const diffDays = Math.ceil(diffMs / (1000 * 3600 * 24));
    return `${diffDays} days left`;
  };

  return (
    <div className="py-6" id="polls-section">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="text-slate-800" size={22} />
            <span>Student Opinion Polls</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Vote on campus issues, college policies, course curriculum proposals, or food options.</p>
        </div>

        {currentUser && (
          <button
            id="btn-launch-poll"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg transition duration-150 cursor-pointer shadow-xs text-sm"
          >
            <Plus size={16} />
            <span>Launch Poll</span>
          </button>
        )}
      </div>

      {/* CREATE POLL MODAL */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto animate-scaleIn">
            <button
              id="btn-close-poll-modal"
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>
            <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
              <Sparkles className="text-indigo-500" size={20} />
              <span>Launch a Campus Poll</span>
            </h3>

            <form onSubmit={handleCreatePoll} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Poll Question</label>
                <input
                  id="poll-question-input"
                  type="text"
                  placeholder="e.g. Should the library be open 24/7 during finals?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Category</label>
                  <select
                    id="poll-cat-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  >
                    <option value="Campus Policies">Campus Policies</option>
                    <option value="Academics">Academics</option>
                    <option value="Student Life">Student Life</option>
                    <option value="Sports & Recreation">Sports & Rec</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Days Active</label>
                  <select
                    id="poll-days-input"
                    value={daysActive}
                    onChange={(e) => setDaysActive(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  >
                    <option value="3">3 Days</option>
                    <option value="5">5 Days</option>
                    <option value="7">7 Days</option>
                    <option value="14">14 Days</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Option Inputs */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">Poll Choices</label>
                  {options.length < 6 && (
                    <button
                      id="btn-add-poll-choice"
                      type="button"
                      onClick={handleAddOption}
                      className="text-xxs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add Option</span>
                    </button>
                  )}
                </div>

                {options.map((opt, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      id={`poll-choice-input-${index}`}
                      type="text"
                      placeholder={`Choice #${index + 1}`}
                      value={opt}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                      required={index < 2}
                    />
                    {options.length > 2 && (
                      <button
                        id={`btn-remove-choice-${index}`}
                        type="button"
                        onClick={() => handleRemoveOption(index)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  id="btn-cancel-poll"
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-sm rounded-lg hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-poll"
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                  <span>Propose Poll</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POLLS CONTENT */}
      {loading && (
        <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center gap-2">
          <Loader2 className="animate-spin text-slate-800" size={32} />
          <span>Collating campus survey tallies...</span>
        </div>
      )}

      {!loading && polls.length === 0 && (
        <div className="bg-white p-16 text-center rounded-xl border border-slate-200">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <Megaphone size={20} />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">No active polls found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Create a survey to gather immediate feedback on student issues, parking, food trucks, or course designs.</p>
        </div>
      )}

      {!loading && polls.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {polls.map((p) => {
            const hasVoted = p.myVoteIndex !== null;
            const daysLeftText = formatExpiryDate(p.expiresAt);
            const isExpired = daysLeftText === 'Expired';

            return (
              <div
                id={`poll-card-${p.id}`}
                key={p.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xxs hover:shadow-xs transition duration-200 flex flex-col justify-between"
              >
                <div>
                  {/* Top line: Author & Expiry info */}
                  <div className="flex items-center justify-between text-xxs font-mono text-slate-400">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-150 uppercase tracking-wider font-semibold">
                      {p.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Clock size={11} />
                      <span className={isExpired ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                        {daysLeftText}
                      </span>
                    </div>
                  </div>

                  {/* Poll Question */}
                  <h4 className="font-bold text-slate-900 text-sm mt-3.5 mb-5 leading-snug">{p.question}</h4>

                  {/* Options Stack */}
                  <div className="space-y-3">
                    {p.options.map((opt, idx) => {
                      const votes = p.voteDistribution[idx] || 0;
                      const percent = p.totalVotes > 0 ? Math.round((votes / p.totalVotes) * 100) : 0;
                      const isMySelection = p.myVoteIndex === idx;

                      return (
                        <button
                          id={`btn-vote-poll-${p.id}-choice-${idx}`}
                          key={idx}
                          onClick={() => !isExpired && handleVote(p.id, idx)}
                          disabled={isExpired || !currentUser}
                          className={`w-full text-left relative p-3 rounded-lg border text-xs font-medium transition duration-200 flex items-center justify-between overflow-hidden cursor-pointer ${
                            isMySelection
                              ? 'border-indigo-500 bg-indigo-50/10'
                              : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                          }`}
                        >
                          {/* Animated Overlay bar representing percentage */}
                          <div 
                            className={`absolute left-0 top-0 bottom-0 transition-all duration-500 -z-0 ${
                              isMySelection ? 'bg-indigo-500/10' : 'bg-slate-200/35'
                            }`}
                            style={{ width: `${percent}%` }}
                          ></div>

                          <div className="relative z-10 flex items-center gap-2">
                            {isMySelection && (
                              <CheckCircle size={14} className="text-indigo-600 shrink-0" />
                            )}
                            <span className={isMySelection ? 'text-indigo-950 font-bold' : 'text-slate-800'}>
                              {opt}
                            </span>
                          </div>

                          <div className="relative z-10 font-mono text-xxs text-slate-500 flex items-center gap-1.5 shrink-0">
                            <span>{votes} votes</span>
                            <span className="font-bold text-slate-800">({percent}%)</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Stats Summary */}
                <div className="mt-5 border-t border-slate-100 pt-3 flex items-center justify-between text-xxs font-mono text-slate-400">
                  <div className="flex items-center gap-2">
                    <img
                      src={p.creatorAvatar}
                      alt={p.creatorName}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span>Proposed by: <strong className="text-slate-600">{p.creatorName}</strong></span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500 font-semibold">
                    <TrendingUp size={12} />
                    <span>Total {p.totalVotes} responses</span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
