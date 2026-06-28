import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AppBadge, AppBreadcrumb, AppCard, AppEmptyState, StatusBadge } from '../../components/ui';
import { BellIcon } from '../../components/icons/Icons';
import { useAuth } from '../../context/AuthContext';
import { getNotifications, markAllAsRead, markAsRead } from '../../services/notificationService';
import { fadeInUp } from '../../utils/animations';

const typeVariant = {
  complaint_status_updated: 'info',
  complaint_resolved: 'success',
  complaint_deleted: 'danger',
  account_blocked: 'danger',
  account_unblocked: 'success',
  general: 'default',
  complaint_created: 'success',
  complaint_assigned: 'info',
  complaint_in_progress: 'info',
  complaint_remarks_added: 'warning',
  complaint_rejected: 'danger',
  new_complaint: 'info',
  high_priority_complaint: 'danger',
  complaint_reopened: 'warning',
  user_registered: 'success',
  user_deleted: 'danger',
  user_blocked: 'danger',
  user_unblocked: 'success',
};

const priorityVariant = {
  Low: 'info',
  Medium: 'warning',
  High: 'danger',
};

function getRelativeTimeString(dateInput) {
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 0) return 'Just now';
  if (diffInSeconds < 60) return 'Just now';
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
  }
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  }
  
  return date.toLocaleDateString();
}

export default function NotificationsPage() {
  const { socket } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        // Automatically mark all notifications as read
        try {
          await markAllAsRead();
          window.dispatchEvent(new Event('notifications_updated'));
        } catch (err) {
          console.error('Failed to mark all as read automatically:', err);
        }

        // Fetch only the last 5 notifications
        const { data } = await getNotifications({ page: 1, limit: 5 });
        if (!active) return;
        setNotifications(data.data.notifications || []);
      } catch {
        if (!active) return;
        setNotifications([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    setTimeout(() => {
      if (active) setLoading(true);
    }, 0);

    run();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleNotification = async (payload) => {
      if (payload.event === 'new_notification') {
        try {
          // Automatically mark the incoming notification as read
          await markAsRead(payload.notification._id);
          window.dispatchEvent(new Event('notifications_updated'));
          
          setNotifications((prev) => {
            const updated = [{ ...payload.notification, isRead: true }, ...prev];
            return updated.slice(0, 5); // Keep only the last 5 notifications
          });
        } catch (err) {
          console.error('Failed to mark incoming notification as read:', err);
          setNotifications((prev) => {
            const updated = [payload.notification, ...prev];
            return updated.slice(0, 5);
          });
        }
      }
    };

    socket.on('notification', handleNotification);
    return () => {
      socket.off('notification', handleNotification);
    };
  }, [socket]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <AppBreadcrumb items={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Notifications' }]} />
          <h1 className="page-header mt-2">Notifications</h1>
          <p className="page-subtitle">Recent notifications (automatically marked as read)</p>
        </div>
      </div>

      <motion.div {...fadeInUp}>
        <AppCard padding={false}>
          {loading ? (
            <p className="p-8 text-center text-muted">Loading notifications...</p>
          ) : notifications.length === 0 ? (
            <AppEmptyState
              icon={BellIcon}
              title="No notifications yet"
              description="You'll see complaint updates and important alerts here."
            />
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {notifications.map((n) => (
                <div
                  key={n._id}
                  className="flex gap-4 p-5 transition-all duration-200 hover:bg-[var(--color-surface-muted)]/40 border-l-4 border-transparent pl-4"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                      <div className="flex items-center gap-2">
                        <p className="text-[15px] text-[var(--color-text)] font-semibold">
                          {n.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs text-[var(--color-text-muted)] font-medium">
                          {getRelativeTimeString(n.createdAt)}
                        </span>
                        <AppBadge variant={typeVariant[n.type] || 'default'}>
                          {n.type?.replace(/_/g, ' ')}
                        </AppBadge>
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {n.message}
                    </p>

                    {n.metadata && (n.metadata.category || n.metadata.status || n.metadata.priority || n.metadata.area) && (
                      <div className="mt-3 flex flex-wrap gap-2 items-center">
                        {n.metadata.category && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 px-2.5 py-0.5 text-xs font-semibold border border-slate-200/50 dark:border-slate-700/50">
                            📂 {n.metadata.category}
                          </span>
                        )}
                        {n.metadata.priority && (
                          <AppBadge variant={priorityVariant[n.metadata.priority] || 'default'}>
                            ⚡ {n.metadata.priority} Priority
                          </AppBadge>
                        )}
                        {n.metadata.status && (
                          <StatusBadge status={n.metadata.status} />
                        )}
                        {n.metadata.area && (
                          <span className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)] font-semibold ml-1">
                            📍 {n.metadata.area}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </AppCard>
      </motion.div>
    </div>
  );
}
