import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  AppBreadcrumb, AppButton, AppCard, AppInput, AppModal, AppSelect, AppTextarea,
} from '../../components/ui';
import {
  completeTransfer, getUsers,
} from '../../services/adminService';

export default function AdminTransferPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [transferType, setTransferType] = useState('existing'); // 'existing' or 'new'
  const [reason, setReason] = useState('');
  const [newAdminId, setNewAdminId] = useState('');
  const [newAdminDetails, setNewAdminDetails] = useState({
    fullName: '',
    username: '',
    email: '',
    mobile: '',
    password: '',
    department: '',
  });

  // Database admins list for dropdown
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  // Security flow states
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Modal control states
  const [passwordModal, setPasswordModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState(false);

  // Fetch other admins
  useEffect(() => {
    let active = true;
    if (transferType === 'existing') {
      setTimeout(() => {
        if (active) setLoadingAdmins(true);
      }, 0);
      getUsers({ role: 'admin' })
        .then((res) => {
          if (!active) return;
          // Filter out current active admin
          const otherAdmins = (res.data?.data?.users || []).filter(
            (u) => u._id !== user?._id
          );
          setAdmins(otherAdmins);
          if (otherAdmins.length > 0) {
            setNewAdminId(otherAdmins[0]._id);
          }
        })
        .catch(() => {
          if (!active) return;
          toast.error('Failed to load administrators list');
        })
        .finally(() => {
          if (active) setLoadingAdmins(false);
        });
    }
    return () => {
      active = false;
    };
  }, [transferType, user]);

  const handleInputChange = (field, val) => {
    setNewAdminDetails((prev) => ({ ...prev, [field]: val }));
  };

  // 1. Submit Initial Form -> Open Password confirmation modal
  const handleInitiate = (e) => {
    e.preventDefault();

    if (!reason.trim()) {
      return toast.error('Please tell us why you are transferring administration rights.');
    }

    if (transferType === 'existing') {
      if (!newAdminId) {
        return toast.error('Please select the administrator you would like to transfer rights to.');
      }
    } else {
      const { fullName, username, email, mobile, password: newPassword } = newAdminDetails;
      if (!fullName.trim() || !username.trim() || !email.trim() || !mobile.trim() || !newPassword) {
        return toast.error('Please fill in all the details to create the new administrator.');
      }

      const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
      if (!usernameRegex.test(username.trim())) {
        return toast.error('The username must be between 3 and 30 characters long and can only contain letters, numbers, or underscores.');
      }

      const emailRegex = /^\S+@\S+\.\S+$/;
      if (!emailRegex.test(email.trim())) {
        return toast.error('Please enter a valid email address (for example: name@example.com).');
      }

      const mobileRegex = /^[6-9]\d{9}$/;
      if (!mobileRegex.test(mobile.trim())) {
        return toast.error('Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.');
      }

      if (newPassword.length < 8) {
        return toast.error('The password must be at least 8 characters long.');
      }
    }

    setPassword('');
    setPasswordModal(true);
  };

  // 2. Confirm Password -> Proceed to final confirmation
  const handleConfirmPassword = async () => {
    if (!password) {
      return toast.error('Please enter your password to confirm.');
    }
    setPasswordModal(false);
    setConfirmModal(true);
  };

  // 3. Final Confirmation -> Complete transfer, log out and redirect to login
  const handleFinalSubmit = async () => {
    setLoading(true);
    try {
      await completeTransfer({
        transferType,
        reason,
        password,
        newAdminId: transferType === 'existing' ? newAdminId : undefined,
        newAdminDetails: transferType === 'new' ? newAdminDetails : undefined,
      });

      toast.success('Administrative rights transferred successfully. Logging out...', {
        duration: 5000,
      });

      setConfirmModal(false);
      setTimeout(async () => {
        await logout();
        navigate('/login');
      }, 2000);
    } catch (err) {
      const errorMsg = err.response?.data?.errors?.[0] || err.response?.data?.message || 'We could not complete the transfer. Please check the details and try again.';
      toast.error(errorMsg);
      setConfirmModal(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <AppBreadcrumb items={[{ label: 'Admin', href: '/admin/dashboard' }, { label: 'Transfer Administration' }]} />
        <h1 className="page-header mt-2">Transfer Administration</h1>
        <p className="page-subtitle">Securely transfer platform administrative access to another user</p>
      </div>

      {!user?.activeAdmin ? (
        <AppCard className="border-t-4 border-t-slate-400">
          <div className="flex flex-col items-center justify-center text-center py-8">
            <div className="h-16 w-16 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full flex items-center justify-center mb-4">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold mb-2">Read-Only Mode</h3>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-md">
              Administrative access has been transferred. This account is no longer authorized to perform administration transfers.
            </p>
          </div>
        </AppCard>
      ) : (
        <AppCard>
          <form onSubmit={handleInitiate} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-[var(--color-text)]">Transfer Option</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setTransferType('existing')}
                  className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center transition-all ${
                    transferType === 'existing'
                      ? 'border-primary-500 bg-primary-50/10 ring-2 ring-primary-500/25'
                      : 'border-[var(--color-border)] hover:bg-[var(--color-surface-muted)]'
                  }`}
                >
                  <span className="font-semibold text-sm">Transfer to Existing Admin</span>
                  <span className="mt-1 text-xs text-[var(--color-text-muted)]">Select from registered admins</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransferType('new')}
                  className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center transition-all ${
                    transferType === 'new'
                      ? 'border-primary-500 bg-primary-50/10 ring-2 ring-primary-500/25'
                      : 'border-[var(--color-border)] hover:bg-[var(--color-surface-muted)]'
                  }`}
                >
                  <span className="font-semibold text-sm">Create New Admin & Transfer</span>
                  <span className="mt-1 text-xs text-[var(--color-text-muted)]">Provision a new administrator</span>
                </button>
              </div>
            </div>

            {transferType === 'existing' ? (
              <div className="space-y-4">
                {loadingAdmins ? (
                  <p className="text-sm text-[var(--color-text-secondary)]">Loading administrators...</p>
                ) : admins.length === 0 ? (
                  <p className="text-sm text-red-500 font-medium">No other administrators available to transfer to.</p>
                ) : (
                  <AppSelect
                    label="Select Administrator"
                    value={newAdminId}
                    onChange={(e) => setNewAdminId(e.target.value)}
                    options={admins.map((adm) => ({
                      value: adm._id,
                      label: `${adm.fullName} (@${adm.username})`,
                    }))}
                  />
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <AppInput
                    label="Full Name *"
                    value={newAdminDetails.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    placeholder="Enter full name"
                    required
                  />
                  <AppInput
                    label="Username *"
                    value={newAdminDetails.username}
                    onChange={(e) => handleInputChange('username', e.target.value)}
                    placeholder="Enter username"
                    required
                  />
                  <AppInput
                    label="Email Address *"
                    type="email"
                    value={newAdminDetails.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="Enter email address"
                    required
                  />
                  <AppInput
                    label="Mobile Number *"
                    value={newAdminDetails.mobile}
                    onChange={(e) => handleInputChange('mobile', e.target.value)}
                    placeholder="e.g. 9876543210"
                    required
                  />
                  <AppInput
                    label="Password *"
                    type="password"
                    value={newAdminDetails.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    placeholder="At least 8 characters"
                    required
                  />
                  <AppInput
                    label="Department"
                    value={newAdminDetails.department}
                    onChange={(e) => handleInputChange('department', e.target.value)}
                    placeholder="e.g. Ministry of Urban Dev"
                  />
                </div>
              </div>
            )}

            <div className="border-t border-[var(--color-border)] pt-5">
              <AppTextarea
                label="Transfer Reason *"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Provide a reason for transferring administrative access (e.g. retirement, transfer of post)..."
                required
              />
            </div>

            <div className="flex justify-end pt-2">
              <AppButton
                type="submit"
                variant="danger"
                disabled={transferType === 'existing' && admins.length === 0}
              >
                Transfer Administration
              </AppButton>
            </div>
          </form>
        </AppCard>
      )}

      {/* Password Confirmation Modal */}
      <AppModal
        isOpen={passwordModal}
        onClose={() => setPasswordModal(false)}
        title="Confirm Password"
        description="Verify your current administrator password to proceed with the transfer."
        footer={
          <>
            <AppButton variant="secondary" onClick={() => setPasswordModal(false)}>
              Cancel
            </AppButton>
            <AppButton variant="danger" loading={loading} onClick={handleConfirmPassword}>
              Confirm Password
            </AppButton>
          </>
        }
      >
        <AppInput
          label="Administrator Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter current password"
          required
        />
      </AppModal>



      {/* Final Double-Confirmation Modal */}
      <AppModal
        isOpen={confirmModal}
        onClose={() => setConfirmModal(false)}
        title="⚠️ WARNING: IRREVERSIBLE TRANSFER"
        description="This action will permanently transfer active administration privileges and log you out."
        footer={
          <>
            <AppButton variant="secondary" onClick={() => setConfirmModal(false)}>
              Cancel
            </AppButton>
            <AppButton variant="danger" loading={loading} onClick={handleFinalSubmit}>
              Yes, Complete Transfer
            </AppButton>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-[var(--color-text-secondary)]">
            By executing this transfer, you verify that administrative authority should be transferred immediately.
          </p>
          <div className="rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/50 p-4 text-xs text-red-600 dark:text-red-400">
            <strong>CRITICAL NOTE:</strong> Your account will be set to read-only mode immediately. You will lose access to all active administrative features (such as status updates, spam deletions, user blocking, and transfers). This action cannot be undone.
          </div>
        </div>
      </AppModal>
    </div>
  );
}
