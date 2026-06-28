import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AppBreadcrumb, AppButton, AppModal, AppSelect, AppTable, StatusBadge, AppTextarea, AppCard, AppInput,
} from '../../components/ui';
import {
  deleteSpamComplaint, getAdminComplaints, updateComplaintStatus, uploadResolutionImage,
} from '../../services/adminService';
import { COMPLAINT_PRIORITY, COMPLAINT_STATUS, getImageUrl, COMPLAINT_CATEGORIES } from '../../utils/constants';

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Advanced Filters states
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [selected, setSelected] = useState(null);
  
  // Modals state
  const [resolveModal, setResolveModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [form, setForm] = useState({ remarks: '', reason: '' });
  const [resolveFile, setResolveFile] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getAdminComplaints({
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
        priority: priority || undefined,
        category: category || undefined,
        area: area || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        sortBy: sortKey,
        sortOrder,
      });
      setComplaints(data.data.complaints || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, status, priority, category, area, fromDate, toDate, sortKey, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(fetchComplaints, search || area ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchComplaints, search, area]);

  const handleSort = (key) => {
    if (sortKey === key) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortOrder('desc'); }
  };

  const handleQuickAssign = async (row) => {
    setActionLoading(true);
    try {
      await updateComplaintStatus(row._id, {
        status: 'Assigned',
        title: 'Department Assigned',
        remarks: 'Assigned to municipal officers for inspection.',
      });
      toast.success('Complaint successfully assigned');
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assign failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuickReopen = async (row) => {
    setActionLoading(true);
    try {
      await updateComplaintStatus(row._id, {
        status: 'Reopened',
        title: 'Complaint Reopened',
        remarks: 'Reopened by administration for further department action.',
      });
      toast.success('Complaint successfully reopened');
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reopen failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolve = async () => {
    if (!form.remarks.trim()) {
      toast.error('Resolution summary is required');
      return;
    }
    if (!resolveFile) {
      toast.error('Please select a resolution image');
      return;
    }
    if (resolveFile.size > 5 * 1024 * 1024) {
      toast.error('Image size must not exceed 5MB');
      return;
    }
    setActionLoading(true);
    try {
      const fd = new FormData();
      fd.append('afterImage', resolveFile);
      fd.append('remarks', form.remarks);
      await uploadResolutionImage(selected._id, fd);
      toast.success('Resolution uploaded successfully. Complaint Resolved.');
      setResolveModal(false);
      setResolveFile(null);
      setForm({ remarks: '', reason: '' });
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    setActionLoading(true);
    try {
      await deleteSpamComplaint(selected._id, form.reason);
      toast.success('Spam complaint deleted successfully');
      setDeleteModal(false);
      setForm({ remarks: '', reason: '' });
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    { key: 'complaintId', label: 'ID', sortable: true },
    { key: 'category', label: 'Category' },
    { key: 'user', label: 'Citizen', render: (row) => row.user?.fullName || '—' },
    { key: 'area', label: 'Area' },
    { key: 'priority', label: 'Priority', sortable: true, render: (row) => (
      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
        row.priority === 'High' ? 'bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400' :
        row.priority === 'Medium' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400' :
        'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
      }`}>
        {row.priority}
      </span>
    )},
    { key: 'status', label: 'Status', sortable: true, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'createdAt', label: 'Date', sortable: true, render: (row) => new Date(row.createdAt).toLocaleDateString() },
    {
      key: 'actions',
      label: 'Quick Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <Link to={`/admin/complaints/${row._id}`} className="text-primary-600 hover:text-primary-800 hover:underline">
            Details
          </Link>
          {row.status === 'Pending' && (
            <button type="button" onClick={() => handleQuickAssign(row)} disabled={actionLoading} className="text-amber-600 hover:text-amber-800 cursor-pointer">
              Assign
            </button>
          )}
          {row.status !== 'Resolved' && (
            <button type="button" onClick={() => { setSelected(row); setResolveModal(true); setResolveFile(null); setForm({ remarks: '', reason: '' }); }} className="text-emerald-600 hover:text-emerald-800 cursor-pointer">
              Resolve
            </button>
          )}
          {row.status === 'Resolved' && (
            <button type="button" onClick={() => handleQuickReopen(row)} disabled={actionLoading} className="text-sky-600 hover:text-sky-800 cursor-pointer">
              Reopen
            </button>
          )}
          <button type="button" onClick={() => { setSelected(row); setDeleteModal(true); setForm({ remarks: '', reason: '' }); }} className="text-red-600 hover:text-red-800 cursor-pointer">
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <AppBreadcrumb items={[{ label: 'Admin', href: '/admin/dashboard' }, { label: 'Complaint Management' }]} />
        <h1 className="page-header mt-2">Complaint Management</h1>
        <p className="page-subtitle">Search, filter, and manage all citizen complaints</p>
      </div>

      {/* Advanced Filter Panel */}
      <AppCard>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 p-1">
          <AppSelect
            label="Category"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            options={[{ value: '', label: 'All categories' }, ...COMPLAINT_CATEGORIES.map((c) => ({ value: c, label: c }))]}
          />
          <AppSelect
            label="Status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            options={[{ value: '', label: 'All statuses' }, ...COMPLAINT_STATUS.map((s) => ({ value: s, label: s }))]}
          />
          <AppSelect
            label="Priority"
            value={priority}
            onChange={(e) => { setPriority(e.target.value); setPage(1); }}
            options={[{ value: '', label: 'All priorities' }, ...COMPLAINT_PRIORITY.map((p) => ({ value: p, label: p }))]}
          />
          <AppInput
            label="Area / Locality"
            value={area}
            onChange={(e) => { setArea(e.target.value); setPage(1); }}
            placeholder="Search Area"
          />
          <div className="flex flex-col space-y-1.5">
            <label className="text-sm font-medium text-[var(--color-text)]">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
              className="input-field py-1.5 px-3 text-sm"
            />
          </div>
          <div className="flex flex-col space-y-1.5">
            <label className="text-sm font-medium text-[var(--color-text)]">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => { setToDate(e.target.value); setPage(1); }}
              className="input-field py-1.5 px-3 text-sm"
            />
          </div>
        </div>
      </AppCard>

      <AppTable
        title="All Complaints"
        subtitle={`${pagination.total} total complaints`}
        columns={columns}
        data={complaints}
        loading={loading}
        searchValue={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        sortKey={sortKey}
        sortOrder={sortOrder}
        onSort={handleSort}
        pagination={{ ...pagination, onPageChange: setPage }}
      />

      {/* Resolve Modal */}
      <AppModal isOpen={resolveModal} onClose={() => setResolveModal(false)} title="Upload Resolution Proof"
        description={selected?.complaintId} footer={<>
          <AppButton variant="secondary" onClick={() => setResolveModal(false)}>Cancel</AppButton>
          <AppButton loading={actionLoading} onClick={handleResolve}>Upload & Resolve</AppButton>
        </>}>
        <div className="space-y-4 text-sm">
          {selected?.beforeImage && (
            <ImagePreview src={selected.beforeImage} label="Complaint Image (Before)" />
          )}
          <AppTextarea label="Resolution Summary (Remarks) *" value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} placeholder="Provide details on how the issue was fixed" required />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[var(--color-text)]">Resolution Image *</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setResolveFile(e.target.files?.[0] || null)} className="input-field" required />
            <p className="text-xs text-[var(--color-text-muted)]">JPEG, PNG or WebP · Max 5MB</p>
          </div>
        </div>
      </AppModal>

      {/* Delete Modal */}
      <AppModal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Spam Complaint"
        description="This action cannot be undone" footer={<>
          <AppButton variant="secondary" onClick={() => setDeleteModal(false)}>Cancel</AppButton>
          <AppButton variant="danger" loading={actionLoading} onClick={handleDelete}>Delete</AppButton>
        </>}>
        <AppTextarea label="Reason for deletion (optional)" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />
      </AppModal>
    </div>
  );
}

const ImagePreview = ({ src, label }) => {
  const url = getImageUrl(src);
  if (!url) return null;
  return (
    <div>
      <p className="table-title mb-2">{label}</p>
      <img src={url} alt={label} className="h-40 w-full rounded-xl border object-cover" />
    </div>
  );
};
