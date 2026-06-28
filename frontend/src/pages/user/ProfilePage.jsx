import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  AppBadge, AppBreadcrumb, AppButton, AppCard, AppInput,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  EyeIcon, EyeOffIcon, ClipboardIcon, ClockIcon, ChartIcon,
} from '../../components/icons/Icons';
import { fadeInUp } from '../../utils/animations';
import { getComplaints } from '../../services/complaintService';

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: 'None', color: 'bg-slate-200 w-0' };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd)) score += 1;
  if (/[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 2) return { score, label: 'Weak', color: 'bg-red-500 w-1/3' };
  if (score <= 4) return { score, label: 'Medium', color: 'bg-amber-500 w-2/3' };
  return { score, label: 'Strong', color: 'bg-emerald-500 w-full' };
};

export default function ProfilePage() {
  const {
    user,
    changePassword,
    updateProfile,
    logout,
  } = useAuth();

  // Profile Edit fields
  const [editing, setEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    fullName: user?.fullName || '',
    mobile: user?.mobile || '',
  });

  // Complaint stats
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [loadingStats, setLoadingStats] = useState(true);

  // Password change states
  const [passwords, setPasswords] = useState({ newPassword: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch complaints for stats
  useEffect(() => {
    getComplaints({ limit: 100 })
      .then((res) => {
        const items = res.data?.data?.complaints || [];
        setStats({
          total: res.data?.data?.pagination?.total || items.length,
          pending: items.filter((c) => c.status === 'Pending').length,
          inProgress: items.filter((c) => c.status === 'In Progress').length,
          resolved: items.filter((c) => c.status === 'Resolved').length,
        });
      })
      .catch(() => {})
      .finally(() => setLoadingStats(false));
  }, []);



  // Sync profile editing initial values on user update
  useEffect(() => {
    let active = true;
    if (user) {
      setTimeout(() => {
        if (active) {
          setProfileData({
            fullName: user.fullName || '',
            mobile: user.mobile || '',
          });
        }
      }, 0);
    }
    return () => {
      active = false;
    };
  }, [user]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (!profileData.fullName.trim() || !profileData.mobile.trim()) {
      return toast.error('Full name and mobile are required');
    }

    setActionLoading(true);
    try {
      await updateProfile(profileData.fullName, profileData.mobile);
      toast.success('Profile updated successfully');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePasswordResetSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 8) {
      return toast.error('Password must be at least 8 characters long');
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      return toast.error('Passwords do not match');
    }

    setActionLoading(true);
    try {
      await changePassword(passwords.newPassword);
      toast.success('Password changed successfully.');
      setPasswords({ newPassword: '', confirmPassword: '' });

      // Force login redirect
      setTimeout(() => {
        logout();
      }, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    } finally {
      setActionLoading(false);
    }
  };

  const strength = getPasswordStrength(passwords.newPassword);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div>
        <AppBreadcrumb items={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Profile' }]} />
        <h1 className="page-header mt-2">Account Profile</h1>
        <p className="page-subtitle">Configure your details, monitor statistics, and update credentials</p>
      </div>

      {/* 1. Profile Header */}
      <motion.div {...fadeInUp}>
        <AppCard className="relative overflow-hidden">
          <div className="absolute right-0 top-0 -mr-16 -mt-16 h-36 w-36 rounded-full bg-primary-500/10 blur-2xl" />
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl gradient-primary text-3xl font-extrabold text-white shadow-lg shadow-primary-500/20">
                {user?.fullName?.charAt(0) || 'U'}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold text-[var(--color-text)]">{user?.fullName}</h2>
                  <AppBadge variant="primary">{user?.role?.toUpperCase()}</AppBadge>
                  {user?.isBlocked ? (
                    <AppBadge variant="danger">Restricted</AppBadge>
                  ) : (
                    <AppBadge variant="success">Active</AppBadge>
                  )}
                </div>
                <p className="text-sm text-[var(--color-text-muted)]">@{user?.username}</p>
                <p className="text-sm text-[var(--color-text-secondary)]">{user?.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <AppButton variant="secondary" onClick={() => setEditing(!editing)}>
                {editing ? 'Cancel Editing' : 'Edit Profile'}
              </AppButton>
            </div>
          </div>
        </AppCard>
      </motion.div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column (Details & Statistics) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* 2. Personal Information Card */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4 mb-5">
                <div>
                  <h3 className="card-title text-lg">Personal Information</h3>
                  <p className="text-xs text-[var(--color-text-muted)]">Official details registered on the complaint tracker</p>
                </div>
                {!editing && (
                  <AppButton variant="secondary" size="sm" onClick={() => setEditing(true)}>
                    Edit Details
                  </AppButton>
                )}
              </div>

              {!editing ? (
                <div className="grid gap-6 sm:grid-cols-2">
                  {[
                    ['Full Name', user?.fullName],
                    ['Username', user?.username],
                    ['Email Address', user?.email],
                    ['Mobile Number', user?.mobile],
                    ['Account Role', user?.role],
                    ['Account Status', user?.isBlocked ? 'Blocked / Restricted' : 'Active'],
                    ['Member Since', user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{label}</p>
                      <p className="text-sm font-semibold text-[var(--color-text)]">{value || '—'}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleProfileUpdate} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <AppInput
                      label="Full Name"
                      value={profileData.fullName}
                      onChange={(e) => setProfileData((p) => ({ ...p, fullName: e.target.value }))}
                      required
                    />
                    <AppInput
                      label="Mobile Number"
                      value={profileData.mobile}
                      onChange={(e) => setProfileData((p) => ({ ...p, mobile: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <AppInput label="Username (Locked)" value={user?.username} disabled />
                    <AppInput label="Email Address (Locked)" value={user?.email} disabled />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <AppButton variant="secondary" onClick={() => setEditing(false)}>Cancel</AppButton>
                    <AppButton type="submit" loading={actionLoading}>Save Changes</AppButton>
                  </div>
                </form>
              )}
            </AppCard>
          </motion.div>

          {/* 3. Complaint Statistics Card */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <div className="border-b border-[var(--color-border)] pb-4 mb-5">
                <h3 className="card-title text-lg">Complaint Statistics</h3>
                <p className="text-xs text-[var(--color-text-muted)]">Summary of civic issues submitted by your account</p>
              </div>

              {loadingStats ? (
                <p className="text-sm text-[var(--color-text-secondary)]">Loading statistics...</p>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    { label: 'Total Files', value: stats.total, color: 'text-blue-500', bg: 'bg-blue-500/10', icon: ClipboardIcon },
                    { label: 'Pending', value: stats.pending, color: 'text-amber-500', bg: 'bg-amber-500/10', icon: ClockIcon },
                    { label: 'In Progress', value: stats.inProgress, color: 'text-sky-500', bg: 'bg-sky-500/10', icon: ChartIcon },
                    { label: 'Resolved', value: stats.resolved, color: 'text-emerald-500', bg: 'bg-emerald-500/10', icon: ClipboardIcon },
                  ].map((stat) => (
                    <div key={stat.label} className="flex flex-col items-center justify-center rounded-2xl border p-4 text-center">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg} ${stat.color} mb-3`}>
                        <stat.icon className="h-5 w-5" />
                      </div>
                      <span className="text-2xl font-extrabold text-[var(--color-text)]">{stat.value}</span>
                      <span className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">{stat.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </AppCard>
          </motion.div>





        </div>

        {/* Right Column (Change Password) */}
        <div className="space-y-8">
          
          {/* 5. Change Password Card */}
          <motion.div {...fadeInUp}>
            <AppCard>
              <div className="border-b border-[var(--color-border)] pb-4 mb-5">
                <h3 className="card-title text-lg">Change Password</h3>
                <p className="text-xs text-[var(--color-text-muted)]">Directly modify account credentials</p>
              </div>

              <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
                <AppInput
                  label="New Password *"
                  type={showPassword ? 'text' : 'password'}
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="At least 8 characters"
                  required
                  rightElement={
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-[var(--color-text-muted)]">
                      {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                  }
                />

                {/* Password Strength Meter */}
                {passwords.newPassword && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[var(--color-text-secondary)]">Strength:</span>
                      <span className={
                        strength.label === 'Weak' ? 'text-red-500' :
                        strength.label === 'Medium' ? 'text-amber-500' : 'text-emerald-500'
                      }>{strength.label}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full transition-all duration-300 ${strength.color}`} />
                    </div>
                  </div>
                )}

                <AppInput
                  label="Confirm Password *"
                  type="password"
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Confirm new password"
                  required
                />

                {/* Real-time Validation Phrasing */}
                {passwords.newPassword && passwords.confirmPassword && (
                  <p className={`text-xs font-semibold ${
                    passwords.newPassword === passwords.confirmPassword ? 'text-emerald-500' : 'text-red-500'
                  }`}>
                    {passwords.newPassword === passwords.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}

                <div className="pt-2">
                  <AppButton
                    type="submit"
                    className="w-full"
                    loading={actionLoading}
                  >
                    Change Password
                  </AppButton>
                </div>
              </form>
            </AppCard>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
