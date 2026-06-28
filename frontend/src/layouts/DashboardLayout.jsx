/* eslint-disable react-refresh/only-export-components */
import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  ShieldIcon, HomeIcon, ClipboardIcon, BellIcon,
  MenuIcon, SunIcon, MoonIcon, LogoutIcon, UsersIcon, ChartIcon, ClockIcon,
} from '../components/icons/Icons';
import { cn } from '../utils/cn';
import { fadeIn } from '../utils/animations';
import { getUnreadCount, getNotifications, markAllAsRead } from '../services/notificationService';

const isLinkActive = (pathname, href) => {
  if (href === '/dashboard' || href === '/admin/dashboard') {
    return pathname === href;
  }
  
  if (href === '/dashboard/complaints') {
    // Match the history list and individual complaint details, but exclude 'File Complaint' (/new)
    return pathname === '/dashboard/complaints' || (pathname.startsWith('/dashboard/complaints/') && pathname !== '/dashboard/complaints/new');
  }

  if (href === '/admin/complaints') {
    return pathname === '/admin/complaints' || pathname.startsWith('/admin/complaints/');
  }

  if (href === '/admin/transfer') {
    return pathname === '/admin/transfer';
  }

  return pathname === href || pathname.startsWith(href + '/');
};

const CogIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.355.133-.75.072-1.076.124a6.57 6.57 0 01-.22-.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.43l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.991l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.645-.869l.214-1.28z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const LockIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
  </svg>
);

function getRelativeTimeString(dateInput) {
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 0) return 'Just now';
  if (diffInSeconds < 60) return 'Just now';
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  }
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) {
    return `${diffInDays}d ago`;
  }
  
  return date.toLocaleDateString();
}

function Sidebar({ links, mobileOpen, onClose }) {
  const location = useLocation();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate('/login');
  };

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r bg-[var(--color-surface)] shadow-[var(--shadow-elevated)] transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary shadow-lg shadow-primary-600/25">
          <ShieldIcon className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-xs text-[var(--color-text-muted)]">Government Portal</p>
          <p className="font-bold text-[var(--color-text)]">Complaint Tracker</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4 scrollbar-thin">
        {links.map((link) => {
          const active = isLinkActive(location.pathname, link.href);
          return (
            <Link
              key={link.href}
              to={link.href}
              onClick={onClose}
              className={cn('sidebar-link', active && 'sidebar-link-active')}
            >
              <link.icon className="h-5 w-5" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition-all duration-200 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
        >
          <LogoutIcon className="h-5 w-5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

function TopNavbar({ title, subtitle, onMenuClick, notificationsPath }) {
  const { user, logout, socket } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const userMenuRef = useRef(null);
  const notifMenuRef = useRef(null);

  const fetchUnreadCount = useCallback(() => {
    getUnreadCount()
      .then((res) => setUnreadCount(res.data.data.unreadCount || 0))
      .catch(() => setUnreadCount(0));
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [location.pathname, fetchUnreadCount]);

  useEffect(() => {
    if (notifDropdownOpen) {
      let active = true;
      const fetchNotifs = async () => {
        // Defer execution to clear synchronous render phase
        await Promise.resolve();
        if (!active) return;
        setLoadingNotifs(true);
        try {
          const res = await getNotifications({ page: 1, limit: 5 });
          if (!active) return;
          setRecentNotifications(res.data.data.notifications || []);
        } catch (err) {
          console.error('Failed to fetch recent notifications', err);
        } finally {
          if (active) setLoadingNotifs(false);
        }
      };
      fetchNotifs();
      return () => {
        active = false;
      };
    }
  }, [notifDropdownOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target)) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    window.addEventListener('notifications_updated', fetchUnreadCount);
    return () => {
      window.removeEventListener('notifications_updated', fetchUnreadCount);
    };
  }, [fetchUnreadCount]);

  useEffect(() => {
    if (!socket) return;

    const handleNotification = (payload) => {
      if (payload.event === 'new_notification') {
        setUnreadCount((c) => c + 1);
        if (notifDropdownOpen) {
          getNotifications({ page: 1, limit: 5 })
            .then((res) => setRecentNotifications(res.data.data.notifications || []))
            .catch((err) => console.error(err));
        }
        toast.success(
          <div className="flex flex-col gap-1 text-left">
            <span className="font-semibold text-sm">{payload.notification.title}</span>
            <span className="text-xs text-[var(--color-text-secondary)]">{payload.notification.message}</span>
          </div>
        );
      }
    };

    socket.on('notification', handleNotification);
    return () => {
      socket.off('notification', handleNotification);
    };
  }, [socket, notifDropdownOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b bg-[var(--color-surface)]/80 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-4 px-4 lg:px-8">
        <div className="flex items-center gap-4">
          <button type="button" onClick={onMenuClick} className="rounded-lg p-2 hover:bg-[var(--color-surface-muted)] lg:hidden">
            <MenuIcon />
          </button>
          <div>
            <h1 className="text-lg font-bold text-[var(--color-text)]">{title}</h1>
            {subtitle && <p className="text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">

          <button type="button" onClick={toggleTheme} className="rounded-xl p-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]">
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>

          {notificationsPath && (
            <div className="relative" ref={notifMenuRef}>
              <button
                type="button"
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                className="relative rounded-xl p-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
              >
                <BellIcon />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-[var(--color-surface)]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-80 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-elevated)] z-50"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--color-border)] px-3 py-2.5 mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                        Recent Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await markAllAsRead();
                              window.dispatchEvent(new Event('notifications_updated'));
                              getNotifications({ page: 1, limit: 5 })
                                .then((res) => setRecentNotifications(res.data.data.notifications || []))
                                .catch((err) => console.error(err));
                            } catch (err) {
                              console.error(err);
                            }
                          }}
                          className="text-[10px] font-semibold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-64 overflow-y-auto space-y-1.5 p-1.5 scrollbar-thin">
                      {loadingNotifs ? (
                        <p className="p-4 text-center text-xs text-[var(--color-text-muted)]">
                          Loading...
                        </p>
                      ) : recentNotifications.length === 0 ? (
                        <p className="p-4 text-center text-xs text-[var(--color-text-muted)]">
                          No recent notifications
                        </p>
                      ) : (
                        recentNotifications.map((n) => (
                          <div
                            key={n._id}
                            className={cn(
                              "rounded-lg p-2.5 transition-all text-left",
                              !n.isRead 
                                ? "bg-primary-50/30 border-l-2 border-primary-500 pl-3" 
                                : "hover:bg-[var(--color-surface-muted)]/40 pl-3"
                            )}
                          >
                            <p className="text-xs font-semibold text-[var(--color-text)]">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                            <span className="text-[9px] text-[var(--color-text-muted)] font-medium mt-1 block">
                              {getRelativeTimeString(n.createdAt)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="border-t border-[var(--color-border)] mt-2 pt-2 text-center">
                      <Link
                        to={notificationsPath}
                        onClick={() => setNotifDropdownOpen(false)}
                        className="block text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline py-1.5"
                      >
                        View all notifications
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 rounded-xl border px-2 py-1.5 hover:bg-[var(--color-surface-muted)] sm:px-3 cursor-pointer"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary text-sm font-bold text-white">
                {user?.fullName?.charAt(0) || 'U'}
              </div>
              <span className="hidden text-sm font-medium sm:block">{user?.fullName}</span>
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="absolute right-0 mt-2 w-56 rounded-xl border bg-[var(--color-surface)] p-2 shadow-[var(--shadow-elevated)] z-50"
                >
                  <div className="border-b px-3 py-2.5 mb-1 text-left">
                    <p className="text-sm font-semibold text-[var(--color-text)] truncate">{user?.fullName}</p>
                    <p className="text-xs text-[var(--color-text-muted)] truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/dashboard/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] transition-all"
                  >
                    <UsersIcon className="h-4.5 w-4.5" />
                    <span>Profile</span>
                  </Link>
                  <Link
                    to="/dashboard/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] transition-all"
                  >
                    <CogIcon className="h-4.5 w-4.5" />
                    <span>Settings</span>
                  </Link>
                  <Link
                    to="/dashboard/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] transition-all"
                  >
                    <LockIcon className="h-4.5 w-4.5" />
                    <span>Change Password</span>
                  </Link>
                  <div className="border-t border-[var(--color-border)] my-1 pt-1" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all cursor-pointer"
                  >
                    <LogoutIcon className="h-4.5 w-4.5" />
                    <span>Logout</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}

export function DashboardLayout({ links, title, subtitle, notificationsPath }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[var(--color-surface-muted)]">
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <Sidebar links={links} mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col">
        <TopNavbar
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setSidebarOpen(true)}
          notificationsPath={notificationsPath}
        />
        <motion.main {...fadeIn} className="flex-1 p-4 lg:p-8">
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}

export const userLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: HomeIcon },
  { href: '/dashboard/complaints/new', label: 'File Complaint', icon: ClipboardIcon },
  { href: '/dashboard/complaints', label: 'Complaint History', icon: ClockIcon },
  { href: '/dashboard/notifications', label: 'Notifications', icon: BellIcon },
  { href: '/dashboard/profile', label: 'Profile', icon: UsersIcon },
];

export const adminLinks = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: ChartIcon },
  { href: '/admin/complaints', label: 'Complaint Management', icon: ClipboardIcon },
  { href: '/admin/users', label: 'User Management', icon: UsersIcon },
  { href: '/admin/transfer', label: 'Transfer Administration', icon: ShieldIcon },
  { href: '/admin/transfer-history', label: 'Transfer History', icon: ClockIcon },
  { href: '/admin/notifications', label: 'Notifications', icon: BellIcon },
  { href: '/admin/activity-logs', label: 'Activity Logs', icon: ClockIcon },
];
