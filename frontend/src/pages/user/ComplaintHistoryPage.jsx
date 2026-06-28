import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AppBreadcrumb, AppButton, AppSelect, AppTable, StatusBadge } from '../../components/ui';
import { getComplaints, deleteComplaint } from '../../services/complaintService';
import { COMPLAINT_STATUS } from '../../utils/constants';

export default function ComplaintHistoryPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getComplaints({
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
      });
      setComplaints(data.data.complaints || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timer = setTimeout(fetchComplaints, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchComplaints, search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this pending complaint?')) return;
    try {
      await deleteComplaint(id);
      toast.success('Complaint deleted');
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const columns = [
    { key: 'complaintId', label: 'Complaint ID' },
    { key: 'category', label: 'Category' },
    { key: 'area', label: 'Area' },
    { key: 'priority', label: 'Priority' },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleDateString() },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <Link to={`/dashboard/complaints/${row._id}`} className="text-sm font-semibold text-primary-600">
            View
          </Link>
          {row.status === 'Pending' && (
            <button type="button" onClick={() => handleDelete(row._id)} className="text-sm font-semibold text-red-600">
              Delete
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <AppBreadcrumb items={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Complaint History' }]} />
          <h1 className="page-header mt-2">Complaint History</h1>
          <p className="page-subtitle">View and manage all your submitted complaints</p>
        </div>
        <Link to="/dashboard/complaints/new">
          <AppButton>File New Complaint</AppButton>
        </Link>
      </div>

      <AppTable
        title="All Complaints"
        subtitle={`${pagination.total} total complaints`}
        columns={columns}
        data={complaints}
        loading={loading}
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search by ID, area..."
        filters={
          <AppSelect
            className="w-full sm:w-56"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            placeholder="All statuses"
            options={[{ value: '', label: 'All statuses' }, ...COMPLAINT_STATUS.map((s) => ({ value: s, label: s }))]}
          />
        }
        pagination={{
          page: pagination.page,
          totalPages: pagination.totalPages,
          total: pagination.total,
          onPageChange: setPage,
        }}
        emptyTitle="No complaints found"
        emptyDescription="File your first complaint to start tracking civic issues."
      />
    </div>
  );
}
