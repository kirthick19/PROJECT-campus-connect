import React, { useEffect, useState } from 'react';
import { AcademicResource, User } from '../types';
import Markdown from 'react-markdown';
import { 
  BookOpen, 
  Plus, 
  Sparkles, 
  X, 
  Loader2,
  Search,
  Download,
  Award,
  ExternalLink,
  HelpCircle,
  FileText,
  Star,
  Check,
  Megaphone
} from 'lucide-react';

interface ResourcesSectionProps {
  currentUser: User | null;
}

export default function ResourcesSection({ currentUser }: ResourcesSectionProps) {
  const [resources, setResources] = useState<AcademicResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Share Resource state
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // AI Summary Modal state
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<AcademicResource | null>(null);
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchResources();
  }, [currentUser]);

  const fetchResources = (searchTerm = '') => {
    setLoading(true);
    let url = '/api/resources';
    if (searchTerm) url += `?search=${encodeURIComponent(searchTerm)}`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setResources(data);
        }
      })
      .catch((err) => console.error('Error fetching academic resources:', err))
      .finally(() => setLoading(false));
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    fetchResources(val);
  };

  const handleShareResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !subjectCode.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          subjectCode,
          downloadUrl: downloadUrl || '#',
        }),
      });

      if (res.ok) {
        setTitle('');
        setDescription('');
        setSubjectCode('');
        setDownloadUrl('');
        setIsOpen(false);
        fetchResources();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to share resource');
      }
    } catch (err) {
      console.error('Error sharing academic resource:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (id: number, url: string) => {
    // Increment local state immediately
    setResources((prev) =>
      prev.map((r) => (r.id === id ? { ...r, downloadCount: r.downloadCount + 1 } : r))
    );

    try {
      await fetch(`/api/resources/${id}/download`, { method: 'POST' });
    } catch (err) {
      console.error('Error incrementing download counter:', err);
    }

    // Direct user (for mock, we alert or direct anchor)
    if (url === '#') {
      alert('Mock PDF download initiated: "CS101_Recursion_Guide_Draft.pdf" saved successfully.');
    } else {
      window.open(url, '_blank');
    }
  };

  const handleTriggerAiSummary = async (resource: AcademicResource) => {
    setSelectedResource(resource);
    setIsAiOpen(true);
    setAiLoading(true);
    setAiSummary('');

    try {
      const res = await fetch(`/api/resources/${resource.id}/summarize`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAiSummary(data.summary);
      } else {
        setAiSummary(data.error || 'The AI assistant failed to process this summary. Make sure process.env.GEMINI_API_KEY is configured correctly.');
      }
    } catch (err) {
      console.error('Error fetching AI study roadmap:', err);
      setAiSummary('Network error during AI summarization. Please try again soon.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="py-6" id="resources-section">
      
      {/* Top section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="text-slate-800" size={22} />
            <span>Academic Resource Hub</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Share lecture summaries, exam cheat sheets, and coding guides. Earn university reputation points.</p>
        </div>

        <div className="flex w-full sm:w-auto gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <input
              id="resource-search-input"
              type="text"
              placeholder="Search Subject (CS101...)"
              value={search}
              onChange={handleSearchChange}
              className="w-full sm:w-60 pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
            <Search size={14} className="absolute left-2.5 top-2 text-slate-400" />
          </div>

          {currentUser && (
            <button
              id="btn-propose-resource"
              onClick={() => setIsOpen(true)}
              className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-1.5 px-3 rounded-lg transition duration-150 cursor-pointer shadow-xs text-xs"
            >
              <Plus size={14} />
              <span>Share Notes</span>
            </button>
          )}
        </div>
      </div>

      {/* SHARE NOTES MODAL */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto animate-scaleIn">
            <button
              id="btn-close-resource-modal"
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>
            <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
              <Sparkles className="text-indigo-500" size={20} />
              <span>Share Academic Material</span>
            </h3>

            <form onSubmit={handleShareResource} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Resource Title</label>
                  <input
                    id="resource-title"
                    type="text"
                    placeholder="e.g. Recursion & Sorting Cheat Sheet"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Subject Code</label>
                  <input
                    id="resource-subject"
                    type="text"
                    placeholder="e.g. CS101"
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white font-mono uppercase"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Description / Key Topics</label>
                <textarea
                  id="resource-description"
                  placeholder="Summarize the core topics covered so other students (and the Gemini AI) can easily index the key formulas..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  required
                ></textarea>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Resource Link / File URL (Optional)</label>
                <input
                  id="resource-url"
                  type="text"
                  placeholder="e.g. Google Drive/Notion shareable link or leave empty for mock file"
                  value={downloadUrl}
                  onChange={(e) => setDownloadUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                />
              </div>

              <div className="flex justify-between items-center border-t border-slate-100 pt-4">
                <span className="text-xxs text-amber-600 font-medium">✨ Earn 20 Reputation Points on publish</span>
                <div className="flex gap-2">
                  <button
                    id="btn-cancel-resource"
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 text-sm rounded-lg hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-submit-resource"
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                    <span>Publish Material</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GEMINI SUMMARY STUDY GUIDE MODAL */}
      {isAiOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-2xl w-full p-6 relative max-h-[85vh] overflow-y-auto animate-scaleIn flex flex-col justify-between">
            <button
              id="btn-close-ai-modal"
              onClick={() => setIsAiOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>

            <div>
              <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <Sparkles size={18} className="animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    Gemini AI Study Guide summary
                  </h3>
                  <p className="text-xxs text-slate-400 font-mono">Resource: {selectedResource?.title} • {selectedResource?.subjectCode}</p>
                </div>
              </div>

              {aiLoading && (
                <div className="py-20 text-center flex flex-col items-center gap-2 text-xs text-slate-500 font-mono">
                  <Loader2 className="animate-spin text-indigo-600" size={32} />
                  <span>Synthesizing notes and compiling custom study plan...</span>
                </div>
              )}

              {!aiLoading && aiSummary && (
                <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed max-h-[50vh] overflow-y-auto pr-2">
                  <div className="markdown-body">
                    <Markdown>{aiSummary}</Markdown>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 mt-6">
              <button
                id="btn-close-ai-guide"
                onClick={() => setIsAiOpen(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer shadow-xxs"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESOURCES DISPLAY */}
      {loading && (
        <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center gap-2">
          <Loader2 className="animate-spin text-slate-800" size={32} />
          <span>Cataloguing study folders and formulas sheets...</span>
        </div>
      )}

      {!loading && resources.length === 0 && (
        <div className="bg-white p-16 text-center rounded-xl border border-slate-200">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <Megaphone size={20} />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">No academic files uploaded</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Upload your notes for active subjects (like Python, Calculus, or Mechanics) to help peers and accumulate reputation points!</p>
        </div>
      )}

      {!loading && resources.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resources.map((r) => (
            <div
              id={`resource-card-${r.id}`}
              key={r.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xxs hover:shadow-xs hover:border-slate-300 transition duration-150 flex flex-col justify-between"
            >
              <div>
                {/* Subject Code Header */}
                <div className="flex justify-between items-center mb-3">
                  <span className="px-2.5 py-0.5 text-xxs font-mono font-bold bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-md">
                    {r.subjectCode}
                  </span>
                  <div className="flex items-center gap-1 font-mono text-xxs text-amber-500 font-bold">
                    <Star size={12} className="fill-amber-400" />
                    <span>{r.rating.toFixed(1)}</span>
                  </div>
                </div>

                <h4 className="font-bold text-slate-900 text-sm leading-snug flex items-start gap-1.5">
                  <FileText size={16} className="text-slate-400 shrink-0 mt-0.5" />
                  <span>{r.title}</span>
                </h4>

                <p className="text-xs text-slate-500 mt-2 leading-relaxed truncate-3-lines">{r.description}</p>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between text-xxs font-mono text-slate-400 mb-4">
                  <span>Uploaded by: <strong className="text-slate-600">{r.sharedByName}</strong></span>
                  <span>{r.downloadCount} downloads</span>
                </div>

                {/* Grid Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id={`btn-download-resource-${r.id}`}
                    onClick={() => handleDownload(r.id, r.downloadUrl)}
                    className="py-1.5 px-3 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 text-xxs flex items-center justify-center gap-1 cursor-pointer shadow-xxs"
                  >
                    <Download size={12} />
                    <span>Download</span>
                  </button>

                  {/* Summarize with Gemini */}
                  <button
                    id={`btn-ai-summarize-${r.id}`}
                    onClick={() => handleTriggerAiSummary(r)}
                    className="py-1.5 px-3 rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 hover:from-indigo-100/60 hover:to-purple-100/60 border border-indigo-100/70 text-indigo-700 font-bold text-xxs flex items-center justify-center gap-1 cursor-pointer shadow-xxs"
                  >
                    <Sparkles size={11} className="text-indigo-600" />
                    <span>AI Study Guide</span>
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
