import React, { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Instagram, Phone, Plus, QrCode, Star, Trash2, X } from 'lucide-react';
import { FeedbackItem, GymProfile } from '../types';
import { getMonogram } from '../utils/storage';

interface FeedbackTabProps {
  profile: GymProfile;
  feedback: FeedbackItem[];
  onAddFeedback: (item: Omit<FeedbackItem, 'id' | 'createdAt'>) => void;
  onToggleStatus: (id: string) => void;
  onDeleteFeedback: (id: string) => void;
}

type FeedbackFilter = 'all' | 'open_complaints' | 'reviews' | 'resolved';

export const FeedbackTab: React.FC<FeedbackTabProps> = ({
  profile,
  feedback,
  onAddFeedback,
  onToggleStatus,
  onDeleteFeedback,
}) => {
  const [filter, setFilter] = useState<FeedbackFilter>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [qrError, setQrError] = useState(false);

  // Form state
  const [authorName, setAuthorName] = useState('');
  const [type, setType] = useState<'review' | 'complaint'>('review');
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');

  const stats = useMemo(() => {
    const rated = feedback.filter((f) => typeof f.rating === 'number' && f.rating >= 1);
    const avg =
      rated.length > 0
        ? (rated.reduce((sum, f) => sum + (f.rating || 0), 0) / rated.length).toFixed(1)
        : null;
    const openComplaints = feedback.filter((f) => f.type === 'complaint' && f.status === 'open').length;
    return {
      total: feedback.length,
      avg,
      ratedCount: rated.length,
      openComplaints,
    };
  }, [feedback]);

  const filteredFeedback = useMemo(() => {
    return feedback.filter((item) => {
      if (filter === 'open_complaints') return item.type === 'complaint' && item.status === 'open';
      if (filter === 'reviews') return item.type === 'review';
      if (filter === 'resolved') return item.status === 'resolved';
      return true;
    });
  }, [feedback, filter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    onAddFeedback({
      authorName: authorName.trim() || 'Anonymous Member',
      type,
      rating,
      message: message.trim(),
      status: type === 'complaint' ? 'open' : 'resolved',
    });
    setAuthorName('');
    setType('review');
    setRating(5);
    setMessage('');
    setShowAddModal(false);
  };

  const formatIgHandle = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return '';
    return cleaned.startsWith('@') || cleaned.startsWith('http') ? cleaned : `@${cleaned}`;
  };

  const igHref = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return '#';
    if (cleaned.startsWith('http')) return cleaned;
    return `https://instagram.com/${cleaned.replace(/^@/, '')}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left/Top Column: Gym Share, Links & Review QR Card */}
      <section className="lg:col-span-5 bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full border border-[#d8a24f]/70 flex items-center justify-center font-bold font-condensed tracking-wider text-[#d8a24f] text-lg bg-[#111822] overflow-hidden shrink-0">
            {profile.logoDataUrl ? (
              <img
                src={profile.logoDataUrl}
                alt={`${profile.name} logo`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getMonogram(profile.name)}</span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white truncate">
              {profile.name.trim() || 'My Gym'}
            </h2>
            <p className="text-xs text-slate-400 truncate">
              {profile.ownerName ? `Managed by ${profile.ownerName}` : 'Member feedback & review desk'}
            </p>
          </div>
        </div>

        {/* Review QR Code */}
        <div className="bg-[#0d131a] border border-slate-800 rounded-xl p-4 flex flex-col items-center text-center gap-2.5">
          {profile.reviewQrDataUrl && !qrError ? (
            <img
              src={profile.reviewQrDataUrl}
              alt="Google Review QR Code"
              referrerPolicy="no-referrer"
              onError={() => setQrError(true)}
              className="w-40 h-40 object-contain rounded-lg bg-white p-1.5"
            />
          ) : (
            <div className="w-32 h-32 rounded-xl border border-dashed border-slate-700 flex flex-col items-center justify-center text-slate-500 gap-1.5">
              <QrCode className="w-8 h-8 text-slate-600" />
              <span className="text-[11px]">No QR uploaded</span>
            </div>
          )}
          <p className="text-[11px] text-slate-400">
            {profile.reviewQrDataUrl
              ? 'Ask members to scan this QR code at the front desk to leave a review.'
              : 'Upload a Review QR code in Overview → Gym Setup to display it here.'}
          </p>
        </div>

        {/* Links from Gym Setup */}
        <div className="space-y-2">
          {profile.googleReviewLink && (
            <a
              href={profile.googleReviewLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider flex items-center justify-center gap-2 transition-colors"
            >
              <span>Open Google Review Link</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <div className="divide-y divide-slate-800/70 text-xs">
            {profile.gymInstagram && (
              <a
                href={igHref(profile.gymInstagram)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 flex items-center justify-between text-slate-300 hover:text-[#d8a24f] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Instagram className="w-3.5 h-3.5 text-slate-400" />
                  <span>Gym Instagram</span>
                </span>
                <span className="font-medium">{formatIgHandle(profile.gymInstagram)}</span>
              </a>
            )}

            {profile.ownerInstagram && (
              <a
                href={igHref(profile.ownerInstagram)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 flex items-center justify-between text-slate-300 hover:text-[#d8a24f] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Instagram className="w-3.5 h-3.5 text-slate-400" />
                  <span>{profile.ownerName ? `${profile.ownerName}` : 'Trainer Instagram'}</span>
                </span>
                <span className="font-medium">{formatIgHandle(profile.ownerInstagram)}</span>
              </a>
            )}

            {profile.ownerPhone && (
              <a
                href={`tel:${profile.ownerPhone.replace(/\s+/g, '')}`}
                className="py-2.5 flex items-center justify-between text-slate-300 hover:text-[#d8a24f] transition-colors tabular-nums"
              >
                <span className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Contact phone</span>
                </span>
                <span className="font-medium">{profile.ownerPhone}</span>
              </a>
            )}

            {!profile.googleReviewLink &&
              !profile.gymInstagram &&
              !profile.ownerInstagram &&
              !profile.ownerPhone && (
                <p className="text-[11px] text-slate-500 pt-1">
                  Add your Google review link, Instagram handles, and phone number in Overview → Gym Setup.
                </p>
              )}
          </div>
        </div>
      </section>

      {/* Right/Main Column: Ratings & Complaints Log */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white">
              Ratings & Complaints
            </h2>
            <p className="text-xs text-slate-400 tabular-nums mt-0.5">
              Average rating {stats.avg ? `${stats.avg} / 5` : '- / 5'} ({stats.ratedCount} rated) ·{' '}
              {stats.openComplaints} open complaints
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Log Feedback</span>
          </button>
        </section>

        {feedback.length > 0 && (
          <div className="grid grid-cols-4 bg-[#141b24] p-1 rounded-xl border border-slate-800/80 gap-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'open_complaints', label: 'Open Issues' },
                { id: 'reviews', label: 'Reviews' },
                { id: 'resolved', label: 'Resolved' },
              ] as { id: FeedbackFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap truncate ${
                  filter === item.id
                    ? 'bg-[#d8a24f] text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {feedback.length === 0 ? (
          <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-6 text-center space-y-3">
            <h3 className="font-condensed font-extrabold uppercase text-base tracking-wider text-slate-100">
              No feedback logged yet
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Record member reviews, ratings, and equipment or facility complaints so nothing gets missed.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider transition-colors whitespace-nowrap"
            >
              Log First Entry
            </button>
          </section>
        ) : filteredFeedback.length === 0 ? (
          <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-6 text-center">
            <p className="text-xs text-slate-400">No entries match this filter.</p>
          </section>
        ) : (
          <section className="space-y-3">
            {filteredFeedback.map((item) => (
              <article
                key={item.id}
                className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-white truncate">{item.authorName}</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span
                        className={
                          item.type === 'complaint'
                            ? item.status === 'open'
                              ? 'text-rose-400 font-semibold'
                              : 'text-emerald-400 font-medium'
                            : 'text-[#d8a24f] font-medium'
                        }
                      >
                        {item.type === 'complaint'
                          ? item.status === 'open'
                            ? 'Open complaint'
                            : 'Resolved complaint'
                          : 'Review'}
                      </span>
                    </div>

                    {typeof item.rating === 'number' && (
                      <div className="flex items-center gap-1 mt-1" aria-label={`${item.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= (item.rating || 0)
                                ? 'text-[#d8a24f] fill-[#d8a24f]'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                        <span className="text-[11px] text-slate-400 ml-1 tabular-nums">
                          {item.rating}/5
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteFeedback(item.id)}
                    aria-label="Delete feedback entry"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/70 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">{item.message}</p>

                {item.type === 'complaint' && (
                  <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(item.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        item.status === 'resolved'
                          ? 'bg-[#0d131a] border border-slate-700 text-slate-300 hover:text-white'
                          : 'bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase tracking-wider'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{item.status === 'resolved' ? 'Reopen Issue' : 'Mark Resolved'}</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </section>
        )}
      </div>

      {/* Log Feedback Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-form-title"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#161f2b] border border-slate-700/80 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id="feedback-form-title"
                className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white"
              >
                Log Member Feedback
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close feedback form"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <span className="block text-[11px] text-slate-400 mb-1 font-medium">Entry type</span>
                <div className="grid grid-cols-2 gap-1.5 bg-[#0d131a] p-1 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setType('review')}
                    className={`min-h-[38px] py-1.5 px-2 rounded-md text-xs font-medium transition-colors ${
                      type === 'review'
                        ? 'bg-[#d8a24f] text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Rating & Review
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('complaint')}
                    className={`min-h-[38px] py-1.5 px-2 rounded-md text-xs font-medium transition-colors ${
                      type === 'complaint'
                        ? 'bg-rose-600 text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Complaint / Issue
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="f-author" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Member name
                </label>
                <input
                  id="f-author"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Member name (or leave blank for Anonymous)"
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1 font-medium">Rating</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="min-w-[40px] min-h-[40px] rounded-lg bg-[#0d131a] border border-slate-800 flex items-center justify-center hover:border-[#d8a24f] transition-colors"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= rating ? 'text-[#d8a24f] fill-[#d8a24f]' : 'text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="f-msg" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Notes / Details
                </label>
                <textarea
                  id="f-msg"
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    type === 'complaint'
                      ? 'Describe the issue (e.g. treadmill belt slipping)...'
                      : 'What did the member say?'
                  }
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0d131a] border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider transition-colors"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
