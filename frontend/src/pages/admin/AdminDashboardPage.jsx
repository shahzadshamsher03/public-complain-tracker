import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
} from 'recharts';
import { UsersIcon, ClipboardIcon, ClockIcon, ChartIcon, BanIcon } from '../../components/icons/Icons';
import StatCard from '../../components/dashboard/StatCard';
import { AppCard, AppTable, StatusBadge } from '../../components/ui';
import { staggerContainer } from '../../utils/animations';
import api from '../../services/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({});
  const [complaints, setComplaints] = useState([]);
  const [activity, setActivity] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, complaintsRes, logsRes, notifRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/complaints', { params: { limit: 5, sortBy: 'createdAt', sortOrder: 'desc' } }),
          api.get('/admin/activity-logs', { params: { limit: 6 } }),
          api.get('/notifications', { params: { limit: 5 } }),
        ]);
        setStats(dashRes.data.data.stats);
        setComplaints(complaintsRes.data.data.complaints || []);
        setActivity(logsRes.data.data.logs || []);
        setNotifications(notifRes.data.data.notifications || []);
      } catch {
        setStats({});
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const columns = [
    { key: 'complaintId', label: 'Complaint ID' },
    { key: 'category', label: 'Category' },
    { key: 'user', label: 'Citizen', render: (row) => row.user?.fullName || '—' },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'priority', label: 'Priority' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <motion.h1 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="page-header">
          Admin Command Center
        </motion.h1>
        <p className="page-subtitle">Enterprise overview of portal operations and citizen services</p>
      </div>

      <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Total Users" value={stats.totalUsers ?? '—'} icon={UsersIcon} gradient="indigo" delay={0} />
        <StatCard title="Total Complaints" value={stats.totalComplaints ?? '—'} icon={ClipboardIcon} gradient="blue" delay={0.05} />
        <StatCard title="Pending" value={stats.pending ?? '—'} icon={ClockIcon} gradient="amber" delay={0.1} />
        <StatCard title="In Progress" value={stats.inProgress ?? '—'} icon={ChartIcon} gradient="sky" delay={0.15} />
        <StatCard title="Resolved" value={stats.resolved ?? '—'} icon={ClipboardIcon} gradient="emerald" delay={0.2} />
        <StatCard title="Blocked Users" value={stats.blockedUsers ?? '—'} icon={BanIcon} gradient="rose" delay={0.25} />
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        <AppCard className="lg:col-span-2" padding>
          <h3 className="card-title mb-1">Complaint Volume</h3>
          <p className="mb-6 text-sm text-[var(--color-text-muted)]">Weekly complaint submissions</p>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={stats.complaintVolume || []}>
              <defs>
                <linearGradient id="colorComplaints" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="var(--color-text-muted)" />
              <YAxis tick={{ fontSize: 12 }} stroke="var(--color-text-muted)" />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--color-border)' }} />
              <Area type="monotone" dataKey="complaints" stroke="#3b82f6" fill="url(#colorComplaints)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </AppCard>

        <AppCard padding>
          <h3 className="card-title mb-1">Status Distribution</h3>
          <p className="mb-6 text-sm text-[var(--color-text-muted)]">Current complaint breakdown</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={[
              { name: 'Pending', value: stats.pending || 0 },
              { name: 'In Progress', value: stats.inProgress || 0 },
              { name: 'Resolved', value: stats.resolved || 0 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="var(--color-text-muted)" />
              <YAxis tick={{ fontSize: 12 }} stroke="var(--color-text-muted)" />
              <Tooltip contentStyle={{ borderRadius: 12 }} />
              <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </AppCard>
      </div>

      {/* Citizen Feedback Analytics Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Card: Customer Satisfaction Gauge & Stats */}
        <AppCard padding>
          <h3 className="card-title mb-1">Citizen Satisfaction</h3>
          <p className="mb-6 text-sm text-[var(--color-text-muted)]">Citizen feedback & rating metrics</p>
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <p className="text-3xl font-extrabold text-[var(--color-text)]">
                  {stats.feedbackMetrics?.averageRating ?? '0.0'}<span className="text-sm font-semibold text-[var(--color-text-secondary)]">/5.0</span>
                </p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-1 font-semibold">Average Rating</p>
              </div>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg
                    key={star}
                    className={`h-5 w-5 ${
                      star <= Math.round(stats.feedbackMetrics?.averageRating || 0)
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-[var(--color-text-muted)] opacity-35'
                    }`}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                  </svg>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-500/5 dark:bg-emerald-500/[0.02] border border-emerald-500/10 p-4 rounded-2xl text-center">
                <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {stats.feedbackMetrics?.citizenSatisfaction ?? 0}%
                </p>
                <p className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider mt-1">Satisfaction Rate</p>
              </div>
              <div className="bg-primary-500/5 dark:bg-primary-500/[0.02] border border-primary-500/10 p-4 rounded-2xl text-center">
                <p className="text-2xl font-extrabold text-primary-500">
                  {stats.feedbackMetrics?.resolvedVsReopenedRatio ?? 0}%
                </p>
                <p className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider mt-1">Success Ratio</p>
              </div>
            </div>

            <div className="text-xs text-[var(--color-text-secondary)] border-t pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <span>Resolved & Closed Complaints</span>
                <span className="font-bold text-[var(--color-text)]">{stats.feedbackMetrics?.resolvedCount ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Reopened Complaints</span>
                <span className="font-bold text-[var(--color-text)]">{stats.feedbackMetrics?.reopenedCount ?? 0}</span>
              </div>
            </div>
          </div>
        </AppCard>

        {/* Center Card: Top Rated Departments */}
        <AppCard padding>
          <h3 className="card-title mb-1">Top Rated Categories</h3>
          <p className="mb-4 text-sm text-[var(--color-text-muted)]">Highest citizen satisfaction ratings</p>
          <div className="space-y-4">
            {(!stats.feedbackMetrics?.topRatedDepartments || stats.feedbackMetrics.topRatedDepartments.length === 0) ? (
              <p className="text-xs text-[var(--color-text-muted)] py-4 text-center">No rating data available yet</p>
            ) : (
              stats.feedbackMetrics.topRatedDepartments.map((dept, index) => (
                <div key={dept._id} className="flex items-center justify-between border-b border-[var(--color-border)]/55 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 w-5 h-5 rounded-full flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="text-xs font-semibold text-[var(--color-text)] truncate max-w-[150px]">
                      {dept._id}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-amber-500/5 px-2 py-0.5 rounded-lg border border-amber-500/10">
                    <svg className="h-3.5 w-3.5 text-amber-500 fill-amber-500" viewBox="0 0 24 24">
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                      {parseFloat(dept.avgRating.toFixed(1))}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </AppCard>

        {/* Right Card: Most Reopened Categories */}
        <AppCard padding>
          <h3 className="card-title mb-1">Most Reopened Categories</h3>
          <p className="mb-4 text-sm text-[var(--color-text-muted)]">Categories requiring revision or follow-up</p>
          <div className="space-y-4">
            {(!stats.feedbackMetrics?.mostReopenedCategories || stats.feedbackMetrics.mostReopenedCategories.length === 0) ? (
              <p className="text-xs text-[var(--color-text-muted)] py-4 text-center">No reopened complaints data</p>
            ) : (
              stats.feedbackMetrics.mostReopenedCategories.map((cat, index) => (
                <div key={cat._id} className="flex items-center justify-between border-b border-[var(--color-border)]/55 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-red-400 bg-red-500/5 w-5 h-5 rounded-full flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="text-xs font-semibold text-[var(--color-text)] truncate max-w-[150px]">
                      {cat._id}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-red-600 dark:text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full">
                    {cat.count} reopened
                  </span>
                </div>
              ))
            )}
          </div>
        </AppCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AppTable
            title="Recent Complaints"
            subtitle="Latest citizen submissions"
            columns={columns}
            data={complaints}
            loading={loading}
          />
        </div>

        <div className="space-y-6">
          <AppCard padding>
            <h3 className="card-title mb-1">Activity Feed</h3>
            <p className="mb-4 text-sm text-[var(--color-text-muted)]">Recent admin actions</p>
            <div className="space-y-4">
              {activity.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No recent activity</p>
              ) : (
                activity.map((log) => (
                  <motion.div
                    key={log._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex gap-3 border-b border-[var(--color-border)] pb-4 last:border-0"
                  >
                    <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
                    <div>
                      <p className="text-sm text-[var(--color-text)]">{log.description}</p>
                      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                        {log.performedBy?.fullName} · {new Date(log.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </AppCard>

          <AppCard padding>
            <h3 className="card-title mb-1">Recent Complaint Notifications</h3>
            <p className="mb-4 text-sm text-[var(--color-text-muted)]">Latest citizen submissions</p>
            <div className="space-y-4">
              {notifications.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">No recent notifications</p>
              ) : (
                notifications.map((n) => (
                  <motion.div
                    key={n._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex gap-3 border-b border-[var(--color-border)] pb-4 last:border-0"
                  >
                    <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary-500 animate-pulse" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-primary-600">{n.metadata?.userName || 'Citizen'}</span>
                        <span className="text-[10px] text-[var(--color-text-muted)] font-medium">
                          {new Date(n.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--color-text-secondary)] leading-relaxed">
                        Submitted a <span className="font-semibold text-[var(--color-text)]">{n.metadata?.category || 'General'}</span> complaint in <span className="font-semibold text-[var(--color-text)]">{n.metadata?.area || '—'}</span>.
                      </p>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </AppCard>
        </div>
      </div>
    </div>
  );
}
