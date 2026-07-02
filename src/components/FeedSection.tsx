import React, { useEffect, useState } from 'react';
import { Post, Comment, User } from '../types';
import { 
  MessageSquare, 
  ArrowUp, 
  ArrowDown, 
  Search, 
  Filter, 
  Plus, 
  Sparkles, 
  Clock, 
  Flame, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle,
  X,
  MapPin,
  Eye,
  Send,
  Loader2,
  ShieldCheck,
  Megaphone
} from 'lucide-react';

interface FeedSectionProps {
  currentUser: User | null;
}

export default function FeedSection({ currentUser }: FeedSectionProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadMoreLoading, setLoadMoreLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  // Filters state
  const [category, setCategory] = useState<string>('');
  const [campus, setCampus] = useState<string>('All');
  const [search, setSearch] = useState<string>('');
  const [algorithm, setAlgorithm] = useState<string>('recent');

  // New post modal / state
  const [isWriteOpen, setIsWriteOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('social');
  const [newCampus, setNewCampus] = useState('Main Campus');
  const [posting, setPosting] = useState(false);
  const [aiWarning, setAiWarning] = useState<{ show: boolean; msg: string; status: string } | null>(null);

  // Active expanded comments tracker
  const [expandedPostComments, setExpandedPostComments] = useState<{ [postId: number]: Comment[] }>({});
  const [commentsLoading, setCommentsLoading] = useState<{ [postId: number]: boolean }>({});
  const [commentInputs, setCommentInputs] = useState<{ [postId: number]: string }>({});
  const [submittingComment, setSubmittingComment] = useState<{ [postId: number]: boolean }>({});

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'academic', label: 'Academics 📚' },
    { value: 'social', label: 'Social & Clubs 🎉' },
    { value: 'qa', label: 'Q&A Help ❓' },
    { value: 'career', label: 'Career & Interns 💼' },
    { value: 'housing', label: 'Housing & Sublets 🏠' },
    { value: 'announcement', label: 'Announcements 📢' },
  ];

  const campuses = ['All', 'Main Campus', 'North Campus', 'Global'];

  // Load Initial Feed
  useEffect(() => {
    setLoading(true);
    setOffset(0);
    fetchPosts(0, true);
  }, [category, campus, algorithm, currentUser]);

  const fetchPosts = (currentOffset: number, isInitial: boolean) => {
    let url = `/api/posts?algorithm=${algorithm}&limit=5&offset=${currentOffset}`;
    if (category) url += `&category=${category}`;
    if (campus && campus !== 'All') url += `&campus=${campus}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          if (isInitial) {
            setPosts(data);
          } else {
            setPosts((prev) => [...prev, ...data]);
          }
          // If returned less than limit, no more posts
          if (data.length < 5) {
            setHasMore(false);
          } else {
            setHasMore(true);
          }
        }
      })
      .catch((err) => console.error('Error fetching posts:', err))
      .finally(() => {
        setLoading(false);
        setLoadMoreLoading(false);
      });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setOffset(0);
    fetchPosts(0, true);
  };

  const handleLoadMore = () => {
    if (loadMoreLoading) return;
    setLoadMoreLoading(true);
    const nextOffset = offset + 5;
    setOffset(nextOffset);
    fetchPosts(nextOffset, false);
  };

  // Submit Post
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    setPosting(true);
    setAiWarning(null);

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          content: newContent,
          category: newCategory,
          campus: newCampus,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        if (data.status === 'flagged_ai') {
          // AI Flagged post content
          setAiWarning({
            show: true,
            status: 'flagged',
            msg: `Campus Security AI flagged this draft: "${data.aiAnalysisNote}". It has been held in moderation pending administrative review.`,
          });
          // Do not close immediately, let them read the AI feedback!
        } else {
          // Approved successfully
          setNewTitle('');
          setNewContent('');
          setIsWriteOpen(false);
          // Reload Feed
          setOffset(0);
          fetchPosts(0, true);
        }
      } else {
        alert(data.error || 'Failed to create post');
      }
    } catch (err) {
      console.error('Error creating post:', err);
    } finally {
      setPosting(false);
    }
  };

  // Vote on Post
  const handleVote = async (postId: number, currentVote: 'up' | 'down' | null, action: 'up' | 'down') => {
    if (!currentUser) return;
    
    // Optimistic UI updates
    let voteTypeToSend: string | null = action;
    if (currentVote === action) {
      voteTypeToSend = null; // Toggle off
    }

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id === postId) {
          let upDelta = 0;
          let downDelta = 0;

          if (p.myVote === action) {
            // Removing vote
            if (action === 'up') upDelta = -1;
            else downDelta = -1;
          } else {
            // Adding/switching vote
            if (action === 'up') {
              upDelta = 1;
              if (p.myVote === 'down') downDelta = -1;
            } else {
              downDelta = 1;
              if (p.myVote === 'up') upDelta = -1;
            }
          }

          return {
            ...p,
            upvotes: p.upvotes + upDelta,
            downvotes: p.downvotes + downDelta,
            myVote: voteTypeToSend as 'up' | 'down' | null,
          };
        }
        return p;
      })
    );

    try {
      await fetch(`/api/posts/${postId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voteType: voteTypeToSend }),
      });
    } catch (err) {
      console.error('Error recording vote:', err);
    }
  };

  // Fetch comments for post
  const toggleComments = async (postId: number) => {
    if (expandedPostComments[postId]) {
      // Collapse comments
      const copy = { ...expandedPostComments };
      delete copy[postId];
      setExpandedPostComments(copy);
      return;
    }

    setCommentsLoading((prev) => ({ ...prev, [postId]: true }));
    try {
      const res = await fetch(`/api/posts/${postId}/comments`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setExpandedPostComments((prev) => ({ ...prev, [postId]: data }));
      }
    } catch (err) {
      console.error('Error loading comments:', err);
    } finally {
      setCommentsLoading((prev) => ({ ...prev, [postId]: false }));
    }
  };

  // Submit Comment
  const handleSubmitComment = async (postId: number) => {
    const content = commentInputs[postId];
    if (!content || !content.trim()) return;

    setSubmittingComment((prev) => ({ ...prev, [postId]: true }));
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (res.ok) {
        // Clear input
        setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
        // Append comment locally
        setExpandedPostComments((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), data],
        }));
        // Update commentCount on post
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id === postId) {
              return { ...p, commentCount: p.commentCount + 1 };
            }
            return p;
          })
        );
      }
    } catch (err) {
      console.error('Error posting comment:', err);
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const handleReportPost = async (postId: number) => {
    const reason = prompt('Please enter the reason for reporting this post:');
    if (!reason || !reason.trim()) return;

    try {
      const res = await fetch(`/api/posts/${postId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        alert('Thank you, this post has been reported and will be reviewed by administrators.');
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to report post.');
      }
    } catch (err) {
      console.error('Error reporting post:', err);
    }
  };

  const getCategoryLabel = (cat: string) => {
    const matched = categories.find((c) => c.value === cat);
    return matched ? matched.label.split(' ')[0] : '📣';
  };

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 py-6" id="forum-feed-section">
      {/* LEFT: Feed Control & Filters Panel */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <h2 className="font-semibold text-slate-900 text-sm uppercase tracking-wider mb-4">Feed Controls</h2>
          
          {/* Write Button */}
          <button
            id="btn-trigger-write-post"
            onClick={() => setIsOpenAndClear(setIsWriteOpen, setAiWarning)}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 px-4 rounded-lg transition duration-150 cursor-pointer shadow-sm text-sm"
          >
            <Plus size={16} />
            <span>Create Campus Thread</span>
          </button>

          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="mt-4 relative">
            <input
              id="feed-search-input"
              type="text"
              placeholder="Search posts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400 focus:bg-white"
            />
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          </form>

          {/* Algorithm selection with Tooltips */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">Feed Ranking</p>
            <div className="space-y-1.5">
              <button
                id="btn-sort-recent"
                onClick={() => setAlgorithm('recent')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-left transition ${
                  algorithm === 'recent' 
                    ? 'bg-slate-100 text-slate-950 font-semibold border-l-3 border-slate-900' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Clock size={14} className={algorithm === 'recent' ? 'text-slate-900' : 'text-slate-400'} />
                <div className="flex-1 min-w-0">
                  <p className="truncate">Recent Streams</p>
                  <p className="text-xxs text-slate-400 truncate">Real-time chronologic university feed</p>
                </div>
              </button>

              <button
                id="btn-sort-top"
                onClick={() => setAlgorithm('top')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-left transition ${
                  algorithm === 'top' 
                    ? 'bg-slate-100 text-slate-950 font-semibold border-l-3 border-slate-900' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <TrendingUp size={14} className={algorithm === 'top' ? 'text-slate-900' : 'text-slate-400'} />
                <div className="flex-1 min-w-0">
                  <p className="truncate">Top Rated</p>
                  <p className="text-xxs text-slate-400 truncate">Ranked purely on net upvote scores</p>
                </div>
              </button>

              <button
                id="btn-sort-hot"
                onClick={() => setAlgorithm('hot')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-left transition ${
                  algorithm === 'hot' 
                    ? 'bg-slate-100 text-slate-950 font-semibold border-l-3 border-slate-900' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flame size={14} className={algorithm === 'hot' ? 'text-slate-900 animate-bounce' : 'text-slate-400'} />
                <div className="flex-1 min-w-0">
                  <p className="truncate">Trending Hot</p>
                  <p className="text-xxs text-slate-400 truncate">Gravity-decay algorithm favoring newer buzz</p>
                </div>
              </button>
            </div>
          </div>

          {/* Campus Filter */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">Campus Branch</p>
            <div className="flex flex-wrap gap-1.5">
              {campuses.map((c) => (
                <button
                  id={`btn-campus-${c}`}
                  key={c}
                  onClick={() => setCampus(c)}
                  className={`px-2.5 py-1 text-xxs font-semibold rounded-md transition ${
                    campus === c
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CENTER & RIGHT: Feed Thread Lists */}
      <div className="lg:col-span-3 space-y-4">
        
        {/* NEW POST WRITING DRAWER / MODAL */}
        {isWriteOpen && (
          <div className="bg-slate-50 border border-slate-300 rounded-xl p-5 shadow-inner relative animate-fadeIn">
            <button
              id="btn-close-new-post"
              onClick={() => setIsWriteOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={18} />
            </button>
            <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
              <Sparkles className="text-amber-500" size={18} />
              <span>Compose Forum Thread</span>
            </h3>

            {aiWarning && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex gap-2">
                <AlertTriangle className="shrink-0 text-rose-600" size={16} />
                <div>
                  <p className="font-semibold">Automated Content Review Alert</p>
                  <p className="mt-1">{aiWarning.msg}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Thread Title</label>
                <input
                  id="new-post-title"
                  type="text"
                  placeholder="Ask a question or share something interesting..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Category</label>
                  <select
                    id="new-post-category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    {categories.filter(c => c.value !== '').map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Campus Hub</label>
                  <select
                    id="new-post-campus"
                    value={newCampus}
                    onChange={(e) => setNewCampus(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    {campuses.filter(c => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Body Content</label>
                <textarea
                  id="new-post-content"
                  placeholder="Keep it helpful and respectful of the campus community..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  required
                ></textarea>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <div className="flex items-center gap-1 text-xxs text-slate-400">
                  <ShieldCheck size={12} className="text-emerald-500" />
                  <span>Real-time safety checks powered by Gemini AI</span>
                </div>
                <div className="flex gap-2">
                  <button
                    id="btn-cancel-post"
                    type="button"
                    onClick={() => setIsWriteOpen(false)}
                    className="px-4 py-1.5 border border-slate-300 text-slate-600 text-xs rounded-lg hover:bg-slate-100 font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-submit-post"
                    type="submit"
                    disabled={posting}
                    className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs rounded-lg font-medium flex items-center gap-1 cursor-pointer"
                  >
                    {posting ? <Loader2 size={12} className="animate-spin" /> : null}
                    <span>Submit Thread</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* FEED CATEGORY FILTER ROW */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-slate-100">
          {categories.map((c) => (
            <button
              id={`category-pill-${c.value || 'all'}`}
              key={c.value}
              onClick={() => setCategory(c.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg shrink-0 transition ${
                category === c.value
                  ? 'bg-slate-100 text-slate-950 font-bold border border-slate-300'
                  : 'bg-white text-slate-600 border border-slate-200/65 hover:bg-slate-50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* FEED LIST */}
        {loading && (
          <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center gap-2">
            <Loader2 className="animate-spin text-slate-800" size={32} />
            <span>Parsing academic network threads...</span>
          </div>
        )}

        {!loading && posts.length === 0 && (
          <div className="bg-white p-16 text-center rounded-xl border border-slate-200">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
              <Megaphone size={20} />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">No campus discussions found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Be the first to create a discussion thread about classes, campus events, housing, or student club updates!</p>
          </div>
        )}

        {!loading && posts.length > 0 && (
          <div className="space-y-4">
            {posts.map((post) => {
              const isFlagged = post.status === 'flagged_ai';
              return (
                <div
                  id={`post-card-${post.id}`}
                  key={post.id}
                  className={`bg-white rounded-xl border p-5 transition duration-200 shadow-xxs flex flex-col gap-4.5 ${
                    isFlagged 
                      ? 'border-rose-300 bg-rose-50/20 shadow-rose-50' 
                      : 'border-slate-200/80 hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  
                  {/* Top Bar: Author, Category & Campus tags */}
                  <div className="flex items-center justify-between gap-2 text-slate-600">
                    <div className="flex items-center gap-3">
                      <img
                        src={post.authorAvatar}
                        alt={post.authorName}
                        className="w-9 h-9 rounded-full object-cover border border-slate-200"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-bold text-slate-900 truncate leading-tight">{post.authorName}</p>
                          <span className="text-xxs font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full capitalize">
                            {post.authorRole === 'club_lead' ? 'Club Organizer' : post.authorRole}
                          </span>
                        </div>
                        <p className="text-xxs text-slate-500 truncate leading-tight font-mono">{post.authorMajor} • {formatTime(post.createdAt)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-1 text-xxs font-semibold text-slate-800 bg-slate-100 border border-slate-200/80 rounded-md shadow-xxs">
                        {getCategoryLabel(post.category)} {post.category.toUpperCase()}
                      </span>
                      <span className="px-2.5 py-1 text-xxs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-100 rounded-md flex items-center gap-1">
                        <MapPin size={10} />
                        {post.campus}
                      </span>
                    </div>
                  </div>

                  {/* Post Content */}
                  <div>
                    {isFlagged && (
                      <div className="mb-3 px-3 py-1.5 bg-rose-100 border border-rose-200 text-rose-800 text-xxs font-semibold rounded-lg flex items-center gap-1.5">
                        <AlertTriangle size={14} className="text-rose-600" />
                        <span>Flagged by AI Security Guard. Hidden from public feed. Submitted for manual review.</span>
                      </div>
                    )}
                    <h4 className="text-base font-bold text-slate-900 leading-snug hover:text-slate-950 transition duration-150">
                      {post.title}
                    </h4>
                    <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap leading-relaxed">{post.content}</p>
                  </div>

                  {/* Actions Bar: Vote, Comment, Views, Moderation */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-slate-500 text-xs">
                    
                    {/* Voting */}
                    <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/50">
                      <button
                        id={`post-${post.id}-vote-up`}
                        onClick={() => handleVote(post.id, post.myVote, 'up')}
                        className={`p-1.5 rounded-md hover:bg-white hover:text-emerald-600 transition flex items-center gap-1 cursor-pointer ${
                          post.myVote === 'up' ? 'bg-white text-emerald-600 font-bold shadow-xxs' : ''
                        }`}
                      >
                        <ArrowUp size={14} />
                        <span className="text-xxs font-mono">{post.upvotes}</span>
                      </button>
                      <span className="h-4 w-px bg-slate-300 mx-1"></span>
                      <button
                        id={`post-${post.id}-vote-down`}
                        onClick={() => handleVote(post.id, post.myVote, 'down')}
                        className={`p-1.5 rounded-md hover:bg-white hover:text-rose-600 transition flex items-center gap-1 cursor-pointer ${
                          post.myVote === 'down' ? 'bg-white text-rose-600 font-bold shadow-xxs' : ''
                        }`}
                      >
                        <ArrowDown size={14} />
                        <span className="text-xxs font-mono">{post.downvotes}</span>
                      </button>
                    </div>

                    {/* Engagement Metas */}
                    <div className="flex items-center gap-4">
                      <button
                        id={`btn-comments-toggle-${post.id}`}
                        onClick={() => toggleComments(post.id)}
                        className="flex items-center gap-1.5 hover:text-slate-800 transition duration-150 cursor-pointer"
                      >
                        <MessageSquare size={14} />
                        <span>{post.commentCount} Comments</span>
                      </button>

                      <div className="flex items-center gap-1.5 font-mono text-xxs text-slate-400">
                        <Eye size={12} />
                        <span>{post.views} Views</span>
                      </div>

                      {currentUser?.id !== post.authorId && (
                        <button
                          id={`btn-report-post-${post.id}`}
                          onClick={() => handleReportPost(post.id)}
                          className="flex items-center gap-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                        >
                          <AlertTriangle size={12} />
                          <span>Report</span>
                        </button>
                      )}
                    </div>

                  </div>

                  {/* COMMENTS DRAWER */}
                  {expandedPostComments[post.id] !== undefined && (
                    <div className="border-t border-slate-100 pt-4 mt-1 bg-slate-50/50 p-4 rounded-xl space-y-3">
                      <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Discussion Threads</h5>
                      
                      {commentsLoading[post.id] && (
                        <div className="text-center py-4 text-xxs text-slate-500 font-mono">
                          Loading community thoughts...
                        </div>
                      )}

                      {!commentsLoading[post.id] && expandedPostComments[post.id].length === 0 && (
                        <p className="text-xxs text-slate-400 italic">No thoughts shared yet. Be the first to start the thread conversation!</p>
                      )}

                      {!commentsLoading[post.id] && expandedPostComments[post.id].length > 0 && (
                        <div className="space-y-3.5 max-h-80 overflow-y-auto pr-2">
                          {expandedPostComments[post.id].map((comm) => (
                            <div key={comm.id} className="flex gap-3 text-slate-800 bg-white p-3 rounded-lg border border-slate-150 shadow-xxs">
                              <img
                                src={comm.authorAvatar}
                                alt={comm.authorName}
                                className="w-7 h-7 rounded-full object-cover border"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="text-xs font-bold text-slate-900">{comm.authorName}</p>
                                  <span className="text-xxs font-mono bg-slate-100 px-1 py-0.2 rounded-md scale-90">{comm.authorRole}</span>
                                  <span className="text-xxs text-slate-400 font-mono">{formatTime(comm.createdAt)}</span>
                                </div>
                                <p className="text-xs text-slate-700 mt-1 leading-relaxed">{comm.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Comment Input Box */}
                      {currentUser && (
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-200">
                          <input
                            id={`comment-input-${post.id}`}
                            type="text"
                            placeholder="Add respectful reply..."
                            value={commentInputs[post.id] || ''}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSubmitComment(post.id);
                            }}
                            className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 text-slate-800"
                          />
                          <button
                            id={`comment-submit-${post.id}`}
                            onClick={() => handleSubmitComment(post.id)}
                            disabled={submittingComment[post.id]}
                            className="p-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
                          >
                            {submittingComment[post.id] ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Send size={12} />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              );
            })}

            {/* Pagination Load More Button */}
            {hasMore && (
              <div className="text-center py-4">
                <button
                  id="btn-load-more-posts"
                  onClick={handleLoadMore}
                  disabled={loadMoreLoading}
                  className="px-5 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 transition shadow-xxs cursor-pointer flex items-center gap-1.5 mx-auto"
                >
                  {loadMoreLoading ? <Loader2 size={14} className="animate-spin" /> : null}
                  <span>Load More Campus Threads</span>
                </button>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

function setIsOpenAndClear(
  setIsWriteOpen: React.Dispatch<React.SetStateAction<boolean>>,
  setAiWarning: React.Dispatch<React.SetStateAction<{ show: boolean; msg: string; status: string } | null>>
) {
  setIsWriteOpen(true);
  setAiWarning(null);
}
