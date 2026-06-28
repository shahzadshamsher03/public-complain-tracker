import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AppBreadcrumb, AppButton, AppCard, AppInput, AppSelect, AppTextarea, StatusBadge, AppBadge,
} from '../../components/ui';
import {
  getAdminComplaint,
  updateComplaintStatus,
  uploadResolutionImage,
  getUserComplaints,
  getActivityLogs,
} from '../../services/adminService';
import { getImageUrl } from '../../utils/constants';
import { fadeInUp } from '../../utils/animations';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix Leaflet marker icon paths in Vite builds
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIconRetina,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [17.7283, 83.3045];

function ChangeMapView({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] !== 0 && center[1] !== 0) {
      map.setView(center, 15);
    }
  }, [center, map]);
  return null;
}

export default function AdminComplaintDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Sidebar states
  const [citizenStats, setCitizenStats] = useState({ total: 0, active: 0, resolved: 0 });
  const [activityHistory, setActivityHistory] = useState([]);

  // Image modal view states
  const [fullScreenOpen, setFullScreenOpen] = useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState('');

  // Refresh trigger state
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Form states
  const [progressForm, setProgressForm] = useState({
    title: '',
    remarks: '',
    status: '',
  });

  const [resolutionForm, setResolutionForm] = useState({
    remarks: '',
  });
  const [resolutionFile, setResolutionFile] = useState(null);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const { data } = await getAdminComplaint(id);
        if (!active) return;
        const c = data.data.complaint;
        setComplaint(c);
        setProgressForm({
          title: '',
          remarks: '',
          status: c.status,
        });

        // Fetch citizen stats
        if (c.user?._id) {
          getUserComplaints(c.user._id, { limit: 100 })
            .then((res) => {
              if (!active) return;
              const list = res.data?.data?.complaints || [];
              setCitizenStats({
                total: list.length,
                active: list.filter((item) => item.status !== 'Resolved').length,
                resolved: list.filter((item) => item.status === 'Resolved').length,
              });
            })
            .catch(() => {});
        }

        // Fetch complaint activity logs
        getActivityLogs({ targetComplaint: c._id, limit: 50 })
          .then((res) => {
            if (!active) return;
            setActivityHistory(res.data?.data?.logs || []);
          })
          .catch(() => {});
      } catch (err) {
        if (!active) return;
        console.error(err);
        toast.error('Failed to load complaint details');
        navigate('/admin/complaints');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [id, refreshTrigger, navigate]);

  const triggerRefresh = () => setRefreshTrigger((prev) => prev + 1);

  const handleProgressUpdate = async (e) => {
    e.preventDefault();
    if (!progressForm.title.trim()) {
      return toast.error('Update title is required');
    }

    setActionLoading(true);
    try {
      await updateComplaintStatus(complaint._id, {
        status: progressForm.status,
        remarks: progressForm.remarks,
        title: progressForm.title,
      });
      toast.success('Complaint progress updated successfully');
      triggerRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update progress');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolutionForm.remarks.trim()) {
      return toast.error('Resolution summary is required');
    }
    if (!resolutionFile) {
      return toast.error('Resolution image upload is required');
    }
    if (resolutionFile.size > 5 * 1024 * 1024) {
      return toast.error('Resolution image must not exceed 5MB');
    }

    setActionLoading(true);
    try {
      const fd = new FormData();
      fd.append('afterImage', resolutionFile);
      fd.append('remarks', resolutionForm.remarks);

      await uploadResolutionImage(complaint._id, fd);
      toast.success('Complaint resolved successfully!');
      setResolutionForm({ remarks: '' });
      setResolutionFile(null);
      triggerRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resolve complaint');
    } finally {
      setActionLoading(false);
    }
  };

  const openImageFullScreen = (src) => {
    const url = getImageUrl(src);
    if (url) {
      setSelectedImageUrl(url);
      setFullScreenOpen(true);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-[var(--color-text-secondary)] font-medium">Loading complaint workspace...</p>
      </div>
    );
  }

  const mapCenter = complaint.latitude && complaint.longitude
    ? [complaint.latitude, complaint.longitude]
    : DEFAULT_CENTER;

  return (
    <div className="space-y-6">
      <div>
        <AppBreadcrumb items={[
          { label: 'Admin', href: '/admin/dashboard' },
          { label: 'Complaints', href: '/admin/complaints' },
          { label: complaint.complaintId },
        ]} />
        <div className="flex flex-col gap-4 mt-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="page-header">{complaint.title || 'Civic Complaint'}</h1>
            <p className="page-subtitle">ID: {complaint.complaintId} · Submitted: {new Date(complaint.createdAt).toLocaleString()}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={complaint.status} />
            <AppBadge variant={complaint.priority === 'High' ? 'danger' : complaint.priority === 'Medium' ? 'primary' : 'success'}>
              {complaint.priority}
            </AppBadge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Main Workspace (Left 3 columns) */}
        <div className="lg:col-span-3 space-y-6">

          {/* 1. Complaint Overview Card */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <h3 className="card-title border-b pb-3 mb-4 text-base font-bold">Complaint Overview</h3>
              <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
                {[
                  ['Category', complaint.category + (complaint.customCategory ? ` (${complaint.customCategory})` : '')],
                  ['Priority', complaint.priority],
                  ['Current Status', complaint.status],
                  ['Area / Locality', complaint.area],
                  ['Landmark', complaint.landmark],
                  ['Street / Address', complaint.street],
                  ['Ward Number', complaint.wardNumber || '—'],
                  ['Pincode', complaint.pincode || '—'],
                  ['Submitted Date', new Date(complaint.createdAt).toLocaleDateString()],
                ].map(([label, val]) => (
                  <div key={label} className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{label}</p>
                    <p className="text-sm font-semibold text-[var(--color-text)]">{val}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 border-t pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Description</p>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed whitespace-pre-line">
                  {complaint.description}
                </p>
              </div>
            </AppCard>
          </motion.div>

          {/* 2. Before/After Media Section */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <h3 className="card-title border-b pb-3 mb-4 text-base font-bold">Attachment & Comparison</h3>
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-600">Before Image</p>
                  {complaint.beforeImage ? (
                    <div className="group relative overflow-hidden rounded-2xl border">
                      <img
                        src={getImageUrl(complaint.beforeImage)}
                        alt="Before Resolution"
                        className="h-64 w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition duration-300">
                        <AppButton size="sm" variant="primary" onClick={() => openImageFullScreen(complaint.beforeImage)}>
                          🔍 Zoom / View Fullscreen
                        </AppButton>
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed bg-slate-50 dark:bg-slate-900/50">
                      <p className="text-sm text-[var(--color-text-muted)]">No image uploaded before submission</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">After Resolution Image</p>
                  {complaint.afterImage ? (
                    <div className="group relative overflow-hidden rounded-2xl border">
                      <img
                        src={getImageUrl(complaint.afterImage)}
                        alt="After Resolution"
                        className="h-64 w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition duration-300">
                        <AppButton size="sm" variant="primary" onClick={() => openImageFullScreen(complaint.afterImage)}>
                          🔍 Zoom / View Fullscreen
                        </AppButton>
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed bg-slate-50 dark:bg-slate-900/50">
                      <p className="text-sm text-[var(--color-text-muted)]">Resolution proof not uploaded yet</p>
                    </div>
                  )}
                </div>
              </div>
            </AppCard>
          </motion.div>

          {/* 3. Map Location Section */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <h3 className="card-title border-b pb-3 mb-4 text-base font-bold">Complaint Location Details</h3>
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Area</p>
                    <p className="text-sm font-semibold text-[var(--color-text)]">{complaint.area}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Landmark</p>
                    <p className="text-sm font-semibold text-[var(--color-text)]">{complaint.landmark || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Street Address</p>
                    <p className="text-sm font-semibold text-[var(--color-text)]">{complaint.street || '—'}</p>
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-2xl border" style={{ zIndex: 1 }}>
                  <MapContainer
                    center={mapCenter}
                    zoom={15}
                    style={{ height: '300px', width: '100%' }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {complaint.latitude && complaint.longitude && (
                      <Marker position={[complaint.latitude, complaint.longitude]} />
                    )}
                    <ChangeMapView center={mapCenter} />
                  </MapContainer>
                </div>
              </div>
            </AppCard>
          </motion.div>

          {/* 4. Timeline Resolution Progress & Update Forms */}
          <div className="grid gap-6 md:grid-cols-2">

            {/* Left: Resolution History Timeline */}
            <motion.div {...fadeInUp}>
              <AppCard className="h-full">
                <h3 className="card-title border-b pb-3 mb-5 text-base font-bold">Resolution Progress</h3>
                <div className="relative border-l-2 border-slate-200 dark:border-slate-800 pl-4 ml-2 space-y-6">
                  {complaint.timeline && complaint.timeline.length > 0 ? (
                    complaint.timeline.map((entry, idx) => (
                      <div key={idx} className="relative">
                        {/* Dot marker */}
                        <div className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary-500 ring-4 ring-white dark:ring-slate-900" />
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[var(--color-text)]">
                              {entry.title || `Status: ${entry.status}`}
                            </span>
                            <StatusBadge status={entry.status} />
                          </div>
                          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                            By {entry.updatedBy?.fullName || 'System'} · {new Date(entry.createdAt).toLocaleString()}
                          </p>
                          {entry.remarks && (
                            <p className="text-sm text-[var(--color-text-secondary)] mt-2 bg-slate-50 dark:bg-slate-900/30 p-2.5 rounded-lg border border-dashed text-xs leading-relaxed">
                              {entry.remarks}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-[var(--color-text-muted)]">No timeline logs found</p>
                  )}
                </div>
              </AppCard>
            </motion.div>

            {/* Right: Update Action Forms */}
            <motion.div {...fadeInUp} className="space-y-6">
              {currentUser?.role === 'admin' && !currentUser?.activeAdmin ? (
                <AppCard className="border-t-4 border-t-slate-400">
                  <div className="flex flex-col items-center justify-center text-center py-6">
                    <div className="h-12 w-12 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full flex items-center justify-center mb-3">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                    <h4 className="text-sm font-bold text-[var(--color-text)]">Read-Only Mode</h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-[200px]">
                      Administrative access has been transferred. This account is read-only.
                    </p>
                  </div>
                </AppCard>
              ) : complaint.status === 'Closed' ? (
                <AppCard className="border-t-4 border-t-slate-400">
                  <div className="flex flex-col items-center justify-center text-center py-6">
                    <div className="h-12 w-12 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full flex items-center justify-center mb-3">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                    <h4 className="text-sm font-bold text-[var(--color-text)]">Complaint Closed</h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-[200px]">
                      This complaint has been closed. No further updates are permitted.
                    </p>
                  </div>
                </AppCard>
              ) : complaint.status === 'Resolved' ? (
                <AppCard className="border-t-4 border-t-amber-500">
                  <div className="flex flex-col items-center justify-center text-center py-6">
                    <div className="h-12 w-12 bg-amber-50 dark:bg-amber-950/20 text-amber-500 rounded-full flex items-center justify-center mb-3">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h4 className="text-sm font-bold text-[var(--color-text)]">Awaiting Citizen Feedback</h4>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1 max-w-[200px]">
                      Resolution submitted. Waiting for the citizen to close or reopen the complaint.
                    </p>
                  </div>
                </AppCard>
              ) : (
                <>
                  {/* Add Progress Update Form */}
                  <AppCard>
                    <h3 className="card-title border-b pb-3 mb-4 text-base font-bold">Add Progress Update</h3>
                    <form onSubmit={handleProgressUpdate} className="space-y-4">
                      <AppInput
                        label="Update Title / Action *"
                        value={progressForm.title}
                        onChange={(e) => setProgressForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="e.g. Site inspection completed"
                        required
                      />

                      <AppSelect
                        label="Update Workflow Status"
                        value={progressForm.status}
                        onChange={(e) => setProgressForm((f) => ({ ...f, status: e.target.value }))}
                        options={[
                          { value: 'Pending', label: 'Pending' },
                          { value: 'Assigned', label: 'Assigned' },
                          { value: 'Inspection Scheduled', label: 'Inspection Scheduled' },
                          { value: 'In Progress', label: 'In Progress' },
                          { value: 'Awaiting Verification', label: 'Awaiting Verification' },
                          { value: 'Reopened', label: 'Reopened' },
                        ]}
                      />

                      <AppTextarea
                        label="Detailed Notes"
                        value={progressForm.remarks}
                        onChange={(e) => setProgressForm((f) => ({ ...f, remarks: e.target.value }))}
                        placeholder="Provide description of actions taken"
                        rows={3}
                      />

                      <AppButton type="submit" loading={actionLoading} className="w-full">
                        Add Progress Update
                      </AppButton>
                    </form>
                  </AppCard>

                  {/* Resolve Complaint Form */}
                  <AppCard className="border-t-4 border-t-emerald-500">
                    <h3 className="card-title border-b pb-3 mb-4 text-base font-bold text-emerald-600">Resolve Complaint</h3>
                    <form onSubmit={handleResolve} className="space-y-4">
                      <AppTextarea
                        label="Resolution Summary *"
                        value={resolutionForm.remarks}
                        onChange={(e) => setResolutionForm((f) => ({ ...f, remarks: e.target.value }))}
                        placeholder="e.g. Pothole filled and road leveled successfully."
                        rows={3}
                        required
                      />

                      <div className="space-y-1.5">
                        <label className="block text-sm font-semibold text-[var(--color-text)]">
                          After Resolution Image *
                        </label>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/jpg,image/webp"
                          onChange={(e) => setResolutionFile(e.target.files?.[0] || null)}
                          className="input-field cursor-pointer file:mr-4 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-700"
                          required
                        />
                        <p className="text-[10px] text-[var(--color-text-muted)]">Upload photograph of the resolved location (JPEG, JPG, PNG, WEBP max 5MB)</p>
                      </div>

                      <AppButton type="submit" loading={actionLoading} className="w-full bg-emerald-600 hover:bg-emerald-700">
                        Submit Resolution Proof
                      </AppButton>
                    </form>
                  </AppCard>
                </>
              )}
            </motion.div>
          </div>
        </div>

        {/* Sidebar Panel (Right column) */}
        <div className="lg:col-span-1 space-y-6">

          {/* Citizen Feedback Section */}
          {complaint.feedback?.isSubmitted && (
            <motion.div {...fadeInUp}>
              <AppCard className="border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/[0.02]">
                <h3 className="card-title border-b pb-3 mb-4 text-sm font-bold text-emerald-800 dark:text-emerald-400">Citizen Feedback</h3>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--color-text-secondary)]">Resolution:</span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-bold ${
                      complaint.feedback.resolutionStatus === 'Yes'
                        ? 'bg-green-500/10 text-green-700 dark:text-green-400'
                        : complaint.feedback.resolutionStatus === 'Partially'
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        : 'bg-red-500/10 text-red-700 dark:text-red-400'
                    }`}>
                      {complaint.feedback.resolutionStatus === 'Yes' ? 'Resolved' : complaint.feedback.resolutionStatus === 'Partially' ? 'Partially Resolved' : 'Not Resolved'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--color-text-secondary)]">Rating:</span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg
                          key={star}
                          className={`h-4 w-4 ${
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
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="font-semibold text-[var(--color-text-secondary)]">Submitted At:</span>
                    <span className="font-medium text-[var(--color-text-secondary)]">
                      {new Date(complaint.feedback.submittedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {complaint.feedback.comment && (
                    <div className="bg-[var(--color-surface)]/50 p-2.5 rounded-lg border border-[var(--color-border)]/50">
                      <p className="font-semibold text-[var(--color-text-muted)] uppercase tracking-wider text-[10px] mb-1">Citizen's Comment</p>
                      <p className="text-xs text-[var(--color-text-secondary)] italic leading-relaxed">"{complaint.feedback.comment}"</p>
                    </div>
                  )}
                </div>
              </AppCard>
            </motion.div>
          )}

          {/* A. Citizen Information */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <h3 className="card-title border-b pb-3 mb-4 text-sm font-bold">Citizen Information</h3>
              <div className="space-y-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary text-base font-bold text-white">
                    {complaint.user?.fullName?.charAt(0) || 'C'}
                  </div>
                  <div>
                    <p className="font-bold text-[var(--color-text)] text-sm">{complaint.user?.fullName}</p>
                    <p className="text-[var(--color-text-muted)] mt-0.5">@{complaint.user?.username}</p>
                  </div>
                </div>
                <div className="border-t pt-3 space-y-3">
                  <div>
                    <p className="font-semibold text-[var(--color-text-muted)] uppercase tracking-wider text-[10px]">Email</p>
                    <p className="font-medium text-[var(--color-text)] mt-0.5 break-all">{complaint.user?.email || '—'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[var(--color-text-muted)] uppercase tracking-wider text-[10px]">Mobile</p>
                    <p className="font-medium text-[var(--color-text)] mt-0.5">{complaint.user?.mobile || '—'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[var(--color-text-muted)] uppercase tracking-wider text-[10px]">Status</p>
                    <div className="mt-1">
                      {complaint.user?.isBlocked ? (
                        <AppBadge variant="danger">Restricted / Blocked</AppBadge>
                      ) : (
                        <AppBadge variant="success">Active Account</AppBadge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </AppCard>
          </motion.div>

          {/* B. Citizen Stats */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <h3 className="card-title border-b pb-3 mb-4 text-sm font-bold">Complaint Statistics</h3>
              <div className="space-y-3 text-xs">
                <p className="text-[var(--color-text-secondary)] mb-1">Historical submissions from this user account:</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border p-2 bg-slate-50 dark:bg-slate-900/40">
                    <p className="text-sm font-extrabold text-[var(--color-text)]">{citizenStats.total}</p>
                    <p className="text-[9px] font-bold text-[var(--color-text-muted)] uppercase mt-0.5">Total</p>
                  </div>
                  <div className="rounded-xl border p-2 bg-amber-500/10 text-amber-600">
                    <p className="text-sm font-extrabold">{citizenStats.active}</p>
                    <p className="text-[9px] font-bold uppercase mt-0.5 text-amber-500">Active</p>
                  </div>
                  <div className="rounded-xl border p-2 bg-emerald-500/10 text-emerald-600">
                    <p className="text-sm font-extrabold">{citizenStats.resolved}</p>
                    <p className="text-[9px] font-bold uppercase mt-0.5 text-emerald-500">Resolved</p>
                  </div>
                </div>
              </div>
            </AppCard>
          </motion.div>

          {/* C. Complaint Audit Log History */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <h3 className="card-title border-b pb-3 mb-4 text-sm font-bold">Activity Audit History</h3>
              <div className="space-y-3.5 max-h-96 overflow-y-auto pr-1 scrollbar-thin">
                {activityHistory.length > 0 ? (
                  activityHistory.map((log) => (
                    <div key={log._id} className="border-b pb-3 text-xs last:border-0 last:pb-0 space-y-1">
                      <p className="font-semibold text-[var(--color-text)]">
                        {log.description}
                      </p>
                      <p className="text-[10px] text-[var(--color-text-muted)]">
                        By {log.performedBy?.fullName} · {new Date(log.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[var(--color-text-muted)]">No activity logs recorded for this complaint</p>
                )}
              </div>
            </AppCard>
          </motion.div>

        </div>
      </div>

      {/* Zoom / Full Screen Image Overlay */}
      <AnimatePresence>
        {fullScreenOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
            onClick={() => setFullScreenOpen(false)}
          >
            <button
              onClick={() => setFullScreenOpen(false)}
              className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-all text-xl cursor-pointer"
            >
              ✕
            </button>
            <motion.img
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              src={selectedImageUrl}
              alt="Zoomed attachment"
              className="max-h-full max-w-full rounded-xl object-contain shadow-2xl transition-transform duration-300 hover:scale-105"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
