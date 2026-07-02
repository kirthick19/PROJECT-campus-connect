import React, { useEffect, useState } from 'react';
import { Event, User } from '../types';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Plus, 
  Sparkles, 
  Clock, 
  X, 
  AlertTriangle, 
  Loader2,
  Check,
  Megaphone
} from 'lucide-react';

interface EventsSectionProps {
  currentUser: User | null;
}

export default function EventsSection({ currentUser }: EventsSectionProps) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Create event modal state
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [category, setCategory] = useState('social');
  const [capacity, setCapacity] = useState('50');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, [currentUser]);

  const fetchEvents = () => {
    setLoading(true);
    fetch('/api/events')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setEvents(data);
        }
      })
      .catch((err) => console.error('Error fetching events:', err))
      .finally(() => setLoading(false));
  };

  const handleRsvp = async (eventId: number, status: 'attending' | 'maybe' | null) => {
    if (!currentUser) return;

    // Optimistic UI updates
    setEvents((prev) =>
      prev.map((e) => {
        if (e.id === eventId) {
          let attendeeDelta = 0;
          
          if (e.myRsvpStatus === 'attending' && status !== 'attending') {
            attendeeDelta = -1;
          } else if (e.myRsvpStatus !== 'attending' && status === 'attending') {
            attendeeDelta = 1;
          }

          return {
            ...e,
            attendeeCount: e.attendeeCount + attendeeDelta,
            myRsvpStatus: status,
          };
        }
        return e;
      })
    );

    try {
      await fetch(`/api/events/${eventId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
    } catch (err) {
      console.error('Error sending RSVP:', err);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !location.trim() || !dateTime || !capacity) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          location,
          dateTime: new Date(dateTime).toISOString(),
          category,
          capacity: Number(capacity),
          imageUrl,
        }),
      });

      if (res.ok) {
        setTitle('');
        setDescription('');
        setLocation('');
        setDateTime('');
        setCapacity('50');
        setImageUrl('');
        setIsOpen(false);
        fetchEvents();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to create event');
      }
    } catch (err) {
      console.error('Error creating event:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatEventDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="py-6" id="events-section">
      
      {/* Top Banner & Control */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="text-slate-800" size={22} />
            <span>Campus Activities & Events</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Discover student workshops, athletic activities, stargazing meetups, and academic hackathons.</p>
        </div>

        {currentUser && (
          <button
            id="btn-propose-event"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg transition duration-150 cursor-pointer shadow-xs text-sm"
          >
            <Plus size={16} />
            <span>Organize Event</span>
          </button>
        )}
      </div>

      {/* CREATE EVENT MODAL */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto animate-scaleIn">
            <button
              id="btn-close-event-modal"
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={20} />
            </button>
            <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
              <Sparkles className="text-indigo-500" size={20} />
              <span>Host a Campus Event</span>
            </h3>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Event Title</label>
                <input
                  id="event-title-input"
                  type="text"
                  placeholder="e.g. Astronomy Night or Chess blitz tournament"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Description</label>
                <textarea
                  id="event-desc-input"
                  placeholder="Outline the schedule, refreshments provided, and what items to bring..."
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
                    id="event-cat-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                  >
                    <option value="academic">Academic / Seminar</option>
                    <option value="social">Social Gatherings</option>
                    <option value="sports">Clubs & Sports</option>
                    <option value="workshop">Workshops & Tech</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Max Capacity</label>
                  <input
                    id="event-cap-input"
                    type="number"
                    min="1"
                    placeholder="e.g. 50"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Location & Room</label>
                  <input
                    id="event-loc-input"
                    type="text"
                    placeholder="e.g. Library 204 or Roof Deck"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Date & Time</label>
                  <input
                    id="event-time-input"
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Banner Image URL (Unsplash - Optional)</label>
                <input
                  id="event-img-input"
                  type="text"
                  placeholder="https://images.unsplash.com/..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  id="btn-cancel-event"
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-sm rounded-lg hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-event"
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                  <span>Propose Event</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EVENTS GRID */}
      {loading && (
        <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center gap-2">
          <Loader2 className="animate-spin text-slate-800" size={32} />
          <span>Synchronizing campus event schedule...</span>
        </div>
      )}

      {!loading && events.length === 0 && (
        <div className="bg-white p-16 text-center rounded-xl border border-slate-200">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <Megaphone size={20} />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">No upcoming activities found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">Get the word out! Propose an active student group session, chess blitz play, or code camp event.</p>
        </div>
      )}

      {!loading && events.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((e) => {
            const seatsLeft = e.capacity - e.attendeeCount;
            const progress = (e.attendeeCount / e.capacity) * 100;
            const isFull = seatsLeft <= 0;

            return (
              <div
                id={`event-card-${e.id}`}
                key={e.id}
                className="bg-white rounded-xl border border-slate-200/80 hover:border-slate-300 hover:shadow-xs transition duration-200 overflow-hidden flex flex-col h-full shadow-xxs"
              >
                {/* Event Image */}
                <div className="h-44 bg-slate-100 relative overflow-hidden shrink-0">
                  <img
                    src={e.imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=400&q=80'}
                    alt={e.title}
                    className="w-full h-full object-cover transition duration-500 hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 px-2 py-0.5 text-xxs font-bold uppercase tracking-wider bg-white text-slate-800 border border-slate-100 rounded-md shadow-xs">
                    {e.category}
                  </span>
                </div>

                {/* Event Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-base leading-snug">{e.title}</h4>
                    <p className="text-slate-500 text-xs mt-1.5 leading-relaxed truncate-3-lines">{e.description}</p>
                    
                    {/* Time & Location */}
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center gap-2 text-xxs font-mono text-slate-600">
                        <Clock size={12} className="text-slate-400" />
                        <span>{formatEventDate(e.dateTime)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xxs font-mono text-slate-600">
                        <MapPin size={12} className="text-slate-400" />
                        <span>{e.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xxs font-mono text-slate-600">
                        <Users size={12} className="text-slate-400" />
                        <span>Organizer: {e.organizerName} ({e.organizerMajor})</span>
                      </div>
                    </div>
                  </div>

                  {/* Attendance Metas & RSVPs */}
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-xxs font-mono text-slate-500 mb-2">
                      <span>{e.attendeeCount} / {e.capacity} RSVPed</span>
                      <span>{isFull ? 'Sold Out' : `${seatsLeft} seats left`}</span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-4">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          isFull ? 'bg-rose-500' : progress > 80 ? 'bg-amber-500' : 'bg-slate-900'
                        }`} 
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      ></div>
                    </div>

                    {/* Actions */}
                    {currentUser && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          id={`btn-rsvp-attend-${e.id}`}
                          onClick={() => handleRsvp(e.id, e.myRsvpStatus === 'attending' ? null : 'attending')}
                          disabled={isFull && e.myRsvpStatus !== 'attending'}
                          className={`py-1.5 px-3 rounded-lg text-xxs font-semibold flex items-center justify-center gap-1 cursor-pointer border shadow-xxs transition-all ${
                            e.myRsvpStatus === 'attending'
                              ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed'
                          }`}
                        >
                          {e.myRsvpStatus === 'attending' ? <Check size={12} /> : null}
                          <span>{e.myRsvpStatus === 'attending' ? 'Attending' : 'RSVP Yes'}</span>
                        </button>

                        <button
                          id={`btn-rsvp-maybe-${e.id}`}
                          onClick={() => handleRsvp(e.id, e.myRsvpStatus === 'maybe' ? null : 'maybe')}
                          className={`py-1.5 px-3 rounded-lg text-xxs font-semibold flex items-center justify-center gap-1 cursor-pointer border shadow-xxs transition-all ${
                            e.myRsvpStatus === 'maybe'
                              ? 'bg-amber-600 border-amber-600 text-white hover:bg-amber-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {e.myRsvpStatus === 'maybe' ? <Check size={12} /> : null}
                          <span>Maybe</span>
                        </button>
                      </div>
                    )}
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
