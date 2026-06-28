import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { AppBadge, AppBreadcrumb, AppButton, AppCard, StatusBadge } from '../../components/ui';
import { getComplaint, submitFeedback } from '../../services/complaintService';
import { getImageUrl } from '../../utils/constants';
import { fadeInUp } from '../../utils/animations';

const RATING_LABELS = {
  1: 'Very Dissatisfied',
  2: 'Dissatisfied',
  3: 'Neutral',
  4: 'Satisfied',
  5: 'Very Satisfied',
};

const CheckCircleIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ExclamationCircleIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);

const XCircleIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const StarIcon = ({ filled, hovered, onClick, onMouseEnter, onMouseLeave }) => (
  <motion.button
    type="button"
    whileHover={{ scale: 1.15 }}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
    className="focus:outline-hidden cursor-pointer p-0.5 transition-colors duration-150"
  >
    <svg
      className={`h-8 w-8 ${
        filled || hovered
          ? 'text-amber-400 fill-amber-400'
          : 'text-[var(--color-text-muted)] opacity-40 hover:opacity-100'
      }`}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.48 3.499c.196-.612 1.056-.612 1.253 0l2.203 6.777a1.125 1.125 0 001.042.756h7.138c.642 0 .908.82.389 1.196l-5.774 4.195a1.125 1.125 0 00-.409 1.258l2.203 6.777c.197.613-.502 1.21-.83 1.055L12 21.052a1.125 1.125 0 00-1.096 0l-5.834 3.195c-.328.156-1.027-.442-.83-1.055l2.203-6.777a1.125 1.125 0 00-.409-1.258L1.314 12.228c-.519-.376-.253-1.196.39-1.196h7.138a1.125 1.125 0 001.042-.756l2.203-6.776z"
      />
    </svg>
  </motion.button>
);

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [resolutionStatus, setResolutionStatus] = useState(null);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!resolutionStatus) {
      toast.error('Please select a resolution status');
      return;
    }
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }
    try {
      setFeedbackLoading(true);
      await submitFeedback(complaint._id, { resolutionStatus, rating, comment });
      toast.success('Feedback submitted successfully');
      setShowSuccess(true);
      setTimeout(async () => {
        const res = await getComplaint(id);
        setComplaint(res.data.data.complaint);
        setShowSuccess(false);
      }, 2500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setFeedbackLoading(false);
    }
  };

  useEffect(() => {
    getComplaint(id)
      .then((res) => setComplaint(res.data.data.complaint))
      .catch(() => setComplaint(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <p className="text-muted">Loading complaint details...</p>;
  }

  if (!complaint) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-lg font-semibold text-[var(--color-text)]">Complaint not found</p>
        <Link to="/dashboard/complaints"><AppButton variant="secondary">Back to History</AppButton></Link>
      </div>
    );
  }

  const imgUrl = getImageUrl;

  return (
    <div className="space-y-6">
      <AppBreadcrumb items={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Complaint History', href: '/dashboard/complaints' },
        { label: complaint.complaintId },
      ]} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-header">{complaint.title || 'Civic Complaint'}</h1>
          <p className="page-subtitle">{complaint.complaintId} · {complaint.category}{complaint.customCategory ? ` (${complaint.customCategory})` : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={complaint.status} />
          <AppBadge variant="primary">{complaint.priority}</AppBadge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div {...fadeInUp} className="space-y-6 lg:col-span-2">
          {/* Feedback section */}
          {complaint.status === 'Resolved' && !complaint.feedback?.isSubmitted && (
            <AppCard className="overflow-hidden border-primary-500/30 shadow-lg relative bg-gradient-to-b from-[var(--color-surface)] to-[var(--color-surface-elevated)]">
              {showSuccess ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center justify-center text-center py-8"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                    className="h-16 w-16 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mb-4"
                  >
                    <CheckCircleIcon className="h-10 w-10" />
                  </motion.div>
                  <h3 className="text-xl font-bold mb-2">Thank you!</h3>
                  <p className="text-sm text-[var(--color-text-secondary)] max-w-md">
                    Your feedback helps us make civic administration better.
                    {resolutionStatus === 'Yes' 
                      ? ' The complaint has been successfully closed.'
                      : ' The complaint status has been updated to Reopened, and the admin has been notified.'}
                  </p>
                </motion.div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h3 className="card-title text-xl mb-1">Resolution Feedback</h3>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                      Please rate the resolution of your complaint. This is required to close the complaint.
                    </p>
                  </div>

                  {/* Step 1: Resolution Status Selection */}
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-[var(--color-text)]">
                      Was your complaint successfully resolved?
                    </label>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {/* Yes Option */}
                      <button
                        type="button"
                        onClick={() => setResolutionStatus('Yes')}
                        className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-center cursor-pointer transition-all duration-200 ${
                          resolutionStatus === 'Yes'
                            ? 'bg-green-500/10 border-green-500 text-green-700 dark:text-green-400 shadow-md ring-2 ring-green-500/20'
                            : 'border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                        }`}
                      >
                        <CheckCircleIcon className={`h-6 w-6 ${resolutionStatus === 'Yes' ? 'text-green-500' : 'text-slate-400'}`} />
                        <div>
                          <p className="text-sm font-semibold">Yes, Resolved</p>
                          <p className="text-xs opacity-80 mt-0.5">Completely satisfied</p>
                        </div>
                      </button>

                      {/* Partially Option */}
                      <button
                        type="button"
                        onClick={() => setResolutionStatus('Partially')}
                        className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-center cursor-pointer transition-all duration-200 ${
                          resolutionStatus === 'Partially'
                            ? 'bg-amber-500/10 border-amber-500 text-amber-700 dark:text-amber-400 shadow-md ring-2 ring-amber-500/20'
                            : 'border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                        }`}
                      >
                        <ExclamationCircleIcon className={`h-6 w-6 ${resolutionStatus === 'Partially' ? 'text-amber-500' : 'text-slate-400'}`} />
                        <div>
                          <p className="text-sm font-semibold">Partially</p>
                          <p className="text-xs opacity-80 mt-0.5">Minor issues left</p>
                        </div>
                      </button>

                      {/* No Option */}
                      <button
                        type="button"
                        onClick={() => setResolutionStatus('No')}
                        className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-center cursor-pointer transition-all duration-200 ${
                          resolutionStatus === 'No'
                            ? 'bg-red-500/10 border-red-500 text-red-700 dark:text-red-400 shadow-md ring-2 ring-red-500/20'
                            : 'border-[var(--color-border)] hover:bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                        }`}
                      >
                        <XCircleIcon className={`h-6 w-6 ${resolutionStatus === 'No' ? 'text-red-500' : 'text-slate-400'}`} />
                        <div>
                          <p className="text-sm font-semibold">No, Unresolved</p>
                          <p className="text-xs opacity-80 mt-0.5">Issues still persist</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Step 2: Rating Stars */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-[var(--color-text)]">
                      Rate our resolution service
                    </label>
                    <div className="flex items-center gap-2 animate-fadeIn">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <StarIcon
                            key={star}
                            filled={star <= rating}
                            hovered={star <= hoveredRating}
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoveredRating(star)}
                            onMouseLeave={() => setHoveredRating(0)}
                          />
                        ))}
                      </div>
                      <span className="text-sm font-medium text-[var(--color-text-secondary)] min-w-[120px]">
                        {RATING_LABELS[rating || hoveredRating] || 'Select rating'}
                      </span>
                    </div>
                  </div>

                  {/* Step 3: Optional Comment Textarea */}
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[var(--color-text)]">
                      Share your experience <span className="text-xs text-[var(--color-text-muted)]">(optional)</span>
                    </label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Add details about the resolution or any unresolved issues..."
                      className="input-field min-h-[100px] w-full resize-y text-sm bg-[var(--color-surface)]"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end">
                    <AppButton
                      onClick={handleFeedbackSubmit}
                      disabled={!resolutionStatus || rating === 0 || feedbackLoading}
                      loading={feedbackLoading}
                      variant="primary"
                    >
                      Submit Feedback
                    </AppButton>
                  </div>
                </div>
              )}
            </AppCard>
          )}

          {complaint.feedback?.isSubmitted && (
            <AppCard className="border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/[0.02]">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <h3 className="card-title text-base font-bold text-emerald-800 dark:text-emerald-400">Citizen Feedback Submitted</h3>
                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                      Submitted on {new Date(complaint.feedback.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      complaint.feedback.resolutionStatus === 'Yes'
                        ? 'bg-green-500/10 text-green-700 dark:text-green-400'
                        : complaint.feedback.resolutionStatus === 'Partially'
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        : 'bg-red-500/10 text-red-700 dark:text-red-400'
                    }`}>
                      {complaint.feedback.resolutionStatus === 'Yes' && <CheckCircleIcon className="h-3.5 w-3.5" />}
                      {complaint.feedback.resolutionStatus === 'Partially' && <ExclamationCircleIcon className="h-3.5 w-3.5" />}
                      {complaint.feedback.resolutionStatus === 'No' && <XCircleIcon className="h-3.5 w-3.5" />}
                      {complaint.feedback.resolutionStatus === 'Yes' ? 'Resolved' : complaint.feedback.resolutionStatus === 'Partially' ? 'Partially Resolved' : 'Not Resolved'}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg
                        key={star}
                        className={`h-5 w-5 ${
                          star <= complaint.feedback.rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-[var(--color-text-muted)] opacity-30'
                        }`}
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                      </svg>
                    ))}
                    <span className="text-xs font-semibold text-[var(--color-text-secondary)] ml-1">
                      ({complaint.feedback.rating}/5 - {RATING_LABELS[complaint.feedback.rating]})
                    </span>
                  </div>

                  {complaint.feedback.comment && (
                    <div className="bg-[var(--color-surface)]/50 p-3 rounded-lg border border-[var(--color-border)]/50">
                      <p className="text-xs text-[var(--color-text-muted)] font-medium mb-1">Citizen's Comment</p>
                      <p className="text-sm text-[var(--color-text-secondary)] italic">"{complaint.feedback.comment}"</p>
                    </div>
                  )}
                </div>
              </div>
            </AppCard>
          )}
          <AppCard>
            <h3 className="card-title mb-4">Complaint Details</h3>
            <div className="space-y-4">
              <div>
                <p className="table-title mb-1">Description</p>
                <p className="text-sm text-[var(--color-text-secondary)]">{complaint.description}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="table-title mb-1">Area / Locality</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{complaint.area}</p>
                </div>
                <div>
                  <p className="table-title mb-1">Landmark</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{complaint.landmark || '—'}</p>
                </div>
                <div>
                  <p className="table-title mb-1">Street / Address</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{complaint.street || '—'}</p>
                </div>
                <div>
                  <p className="table-title mb-1">Ward Number</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{complaint.wardNumber || '—'}</p>
                </div>
                <div>
                  <p className="table-title mb-1">Pincode</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{complaint.pincode || '—'}</p>
                </div>
                <div>
                  <p className="table-title mb-1">Submitted</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{new Date(complaint.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="table-title mb-1">Last Updated</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{new Date(complaint.updatedAt).toLocaleString()}</p>
                </div>
              </div>
              {complaint.remarks && (
                <div>
                  <p className="table-title mb-1">Official Remarks</p>
                  <p className="text-sm text-[var(--color-text-secondary)]">{complaint.remarks}</p>
                </div>
              )}
            </div>
          </AppCard>

          {(complaint.beforeImage || complaint.afterImage) && (
            <AppCard>
              <h3 className="card-title mb-4">Images</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {complaint.beforeImage && (
                  <div>
                    <p className="table-title mb-2">Before</p>
                    <img src={imgUrl(complaint.beforeImage)} alt="Before" className="rounded-xl border object-cover w-full h-48" />
                  </div>
                )}
                {complaint.afterImage && (
                  <div>
                    <p className="table-title mb-2">After Resolution</p>
                    <img src={imgUrl(complaint.afterImage)} alt="After" className="rounded-xl border object-cover w-full h-48" />
                  </div>
                )}
              </div>
            </AppCard>
          )}
        </motion.div>

        <motion.div {...fadeInUp}>
          <AppCard>
            <h3 className="card-title mb-4">Status Timeline</h3>
            <div className="space-y-4">
              {(complaint.timeline || []).length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No timeline entries yet</p>
              ) : (
                complaint.timeline.map((entry, idx) => (
                  <div key={idx} className="flex gap-3 border-b border-[var(--color-border)] pb-4 last:border-0">
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
                    <div>
                      <StatusBadge status={entry.status} />
                      {entry.remarks && <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{entry.remarks}</p>}
                      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                        {entry.updatedBy?.fullName || 'System'} · {new Date(entry.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </AppCard>
        </motion.div>
      </div>
    </div>
  );
}
