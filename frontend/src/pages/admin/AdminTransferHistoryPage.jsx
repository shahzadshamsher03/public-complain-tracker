import { useCallback, useEffect, useState } from 'react';
import { AppBreadcrumb, AppTable } from '../../components/ui';
import { getTransferHistory } from '../../services/adminService';

export default function AdminTransferHistoryPage() {
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getTransferHistory({ page, limit: 10, search: search || undefined });
      setTransfers(data.data.transfers || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setTransfers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(fetchHistory, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchHistory, search]);

  const columns = [
    {
      key: 'oldAdmin',
      label: 'Previous Admin',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[var(--color-text)]">
            {row.oldAdmin?.fullName || 'Unknown'}
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">
            {row.oldAdmin?.username ? `@${row.oldAdmin.username}` : ''}
            {row.oldAdmin?.department ? ` · ${row.oldAdmin.department}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'newAdmin',
      label: 'New Admin',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[var(--color-text)]">
            {row.newAdmin?.fullName || 'Unknown'}
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">
            {row.newAdmin?.username ? `@${row.newAdmin.username}` : ''}
            {row.newAdmin?.department ? ` · ${row.newAdmin.department}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'transferDate',
      label: 'Transfer Date',
      render: (row) => new Date(row.transferDate || row.createdAt).toLocaleString(),
    },
    { key: 'reason', label: 'Reason' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <AppBreadcrumb items={[{ label: 'Admin', href: '/admin/dashboard' }, { label: 'Transfer History' }]} />
        <h1 className="page-header mt-2">Transfer History</h1>
        <p className="page-subtitle">Historical log of administration transfers</p>
      </div>

      <AppTable
        title="Admin Transfers Log"
        subtitle={`${pagination.total} transfers recorded`}
        columns={columns}
        data={transfers}
        loading={loading}
        searchValue={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search by administrator name or reason..."
        pagination={{ ...pagination, onPageChange: setPage }}
        emptyTitle="No transfer history"
        emptyDescription="Administrative transfers will be logged here."
      />
    </div>
  );
}
