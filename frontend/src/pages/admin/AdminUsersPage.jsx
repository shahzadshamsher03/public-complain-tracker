import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  AppBadge, AppBreadcrumb, AppButton, AppModal, AppSelect, AppTable, AppTextarea,
} from '../../components/ui';
import { blockUser, deleteUser, getUsers, unblockUser } from '../../services/adminService';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [blocked, setBlocked] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [selected, setSelected] = useState(null);
  const [blockModal, setBlockModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getUsers({
        page, limit: 10, search: search || undefined,
        role: role || undefined,
        isBlocked: blocked || undefined,
      });
      setUsers(data.data.users || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, role, blocked]);

  useEffect(() => {
    const timer = setTimeout(fetchUsers, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchUsers, search]);

  const handleBlock = async () => {
    setActionLoading(true);
    try {
      await blockUser(selected._id, reason);
      toast.success('User blocked');
      setBlockModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Block failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnblock = async (user) => {
    try {
      await unblockUser(user._id);
      toast.success('User unblocked');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unblock failed');
    }
  };

  const handleDelete = async () => {
    setActionLoading(true);
    try {
      await deleteUser(selected._id);
      toast.success('User deleted');
      setDeleteModal(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    { key: 'fullName', label: 'Name' },
    { key: 'username', label: 'Username' },
    { key: 'email', label: 'Email' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'role', label: 'Role', render: (row) => <AppBadge variant="primary">{row.role}</AppBadge> },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <AppBadge variant={row.isBlocked ? 'danger' : row.isVerified ? 'success' : 'warning'} dot>
          {row.isBlocked ? 'Blocked' : row.isVerified ? 'Active' : 'Unverified'}
        </AppBadge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          {currentUser?.activeAdmin && row.role !== 'admin' && !row.isBlocked && (
            <button type="button" onClick={() => { setSelected(row); setBlockModal(true); setReason(''); }} className="text-sm font-semibold text-amber-600 cursor-pointer">Block</button>
          )}
          {currentUser?.activeAdmin && row.isBlocked && (
            <button type="button" onClick={() => handleUnblock(row)} className="text-sm font-semibold text-emerald-600 cursor-pointer">Unblock</button>
          )}
          {currentUser?.activeAdmin && row.role !== 'admin' && (
            <button type="button" onClick={() => { setSelected(row); setDeleteModal(true); }} className="text-sm font-semibold text-red-600 cursor-pointer">Delete</button>
          )}
          {!currentUser?.activeAdmin && (
            <span className="text-xs text-[var(--color-text-muted)] italic">Read-only</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <AppBreadcrumb items={[{ label: 'Admin', href: '/admin/dashboard' }, { label: 'User Management' }]} />
        <h1 className="page-header mt-2">User Management</h1>
        <p className="page-subtitle">View, block, and manage registered citizens</p>
      </div>

      <AppTable
        title="All Users"
        subtitle={`${pagination.total} registered users`}
        columns={columns}
        data={users}
        loading={loading}
        searchValue={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search by name, email, mobile..."
        filters={
          <div className="flex gap-2">
            <AppSelect
              className="w-full sm:w-36"
              value={role}
              onChange={(e) => { setRole(e.target.value); setPage(1); }}
              options={[
                { value: '', label: 'All roles' },
                { value: 'citizen', label: 'Citizen' },
                { value: 'officer', label: 'Officer' },
                { value: 'admin', label: 'Admin' },
              ]}
            />
            <AppSelect
              className="w-full sm:w-36"
              value={blocked}
              onChange={(e) => { setBlocked(e.target.value); setPage(1); }}
              options={[
                { value: '', label: 'All status' },
                { value: 'true', label: 'Blocked' },
                { value: 'false', label: 'Active' },
              ]}
            />
          </div>
        }
        pagination={{ ...pagination, onPageChange: setPage }}
        emptyTitle="No users found"
        emptyDescription="No users match your search criteria."
      />

      <AppModal isOpen={blockModal} onClose={() => setBlockModal(false)} title="Block User"
        description={selected?.fullName} footer={<>
          <AppButton variant="secondary" onClick={() => setBlockModal(false)}>Cancel</AppButton>
          <AppButton variant="danger" loading={actionLoading} onClick={handleBlock}>Block User</AppButton>
        </>}>
        <AppTextarea label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for blocking this user" />
      </AppModal>

      <AppModal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete User"
        description={`Permanently delete ${selected?.fullName}? This removes all their data.`} footer={<>
          <AppButton variant="secondary" onClick={() => setDeleteModal(false)}>Cancel</AppButton>
          <AppButton variant="danger" loading={actionLoading} onClick={handleDelete}>Delete User</AppButton>
        </>}>
        <p className="text-sm text-[var(--color-text-secondary)]">This will delete the user and all associated complaints, notifications, and OTP records.</p>
      </AppModal>
    </div>
  );
}
