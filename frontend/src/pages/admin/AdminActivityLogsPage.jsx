/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react';
import { AppBadge, AppBreadcrumb, AppSelect, AppTable } from '../../components/ui';
import { getActivityLogs } from '../../services/adminService';
import { ACTIVITY_ACTIONS } from '../../utils/constants';

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getActivityLogs({ page, limit: 15, action: action || undefined });
      setLogs(data.data.logs || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, action]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const actionVariant = {
    complaint_status_update: 'info',
    user_blocked: 'danger',
    user_unblocked: 'success',
    complaint_deleted: 'warning',
    ADMIN_TRANSFER: 'success',
  };

  const columns = [
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <AppBadge variant={actionVariant[row.action] || 'default'}>
          {ACTIVITY_ACTIONS[row.action] || row.action}
        </AppBadge>
      ),
    },
    { key: 'description', label: 'Description' },
    { key: 'performedBy', label: 'Performed By', render: (row) => row.performedBy?.fullName || '—' },
    { key: 'targetUser', label: 'Target User', render: (row) => row.targetUser?.fullName || '—' },
    { key: 'targetComplaint', label: 'Complaint', render: (row) => row.targetComplaint?.complaintId || '—' },
    { key: 'createdAt', label: 'Date', render: (row) => new Date(row.createdAt).toLocaleString() },
  ];

  return (
    <div className="space-y-6">
      <div>
        <AppBreadcrumb items={[{ label: 'Admin', href: '/admin/dashboard' }, { label: 'Activity Logs' }]} />
        <h1 className="page-header mt-2">Activity Logs</h1>
        <p className="page-subtitle">Audit trail of admin actions on the platform</p>
      </div>

      <AppTable
        title="Activity Log"
        subtitle={`${pagination.total} total entries`}
        columns={columns}
        data={logs}
        loading={loading}
        filters={
          <AppSelect
            className="w-full sm:w-64"
            value={action}
            onChange={(e) => { setAction(e.target.value); setPage(1); }}
            options={[
              { value: '', label: 'All actions' },
              ...Object.entries(ACTIVITY_ACTIONS).map(([value, label]) => ({ value, label })),
            ]}
          />
        }
        pagination={{ ...pagination, onPageChange: setPage }}
        emptyTitle="No activity logs"
        emptyDescription="Admin actions will be recorded here."
      />
    </div>
  );
}
