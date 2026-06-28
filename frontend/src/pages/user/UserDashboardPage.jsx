import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ClipboardIcon, ClockIcon, ChartIcon } from '../../components/icons/Icons';
import StatCard from '../../components/dashboard/StatCard';
import { AppButton, AppCard, AppTable, StatusBadge } from '../../components/ui';
import { staggerContainer } from '../../utils/animations';
import { getComplaints } from '../../services/complaintService';

export default function UserDashboardPage() {
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await getComplaints({ limit: 100 });
        const items = data.data.complaints || [];
        setComplaints(items.slice(0, 5));
        setStats({
          total: data.data.pagination?.total || items.length,
          pending: items.filter((c) => c.status === 'Pending').length,
          inProgress: items.filter((c) => c.status === 'In Progress').length,
          resolved: items.filter((c) => c.status === 'Resolved').length,
        });
      } catch {
        setComplaints([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const columns = [
    { key: 'complaintId', label: 'ID' },
    { key: 'category', label: 'Category' },
    { key: 'area', label: 'Area' },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      label: '',
      render: (row) => (
        <Link to={`/dashboard/complaints/${row._id}`} className="text-sm font-semibold text-primary-600 hover:text-primary-700">
          View
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <motion.h1 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="page-header">
            Citizen Dashboard
          </motion.h1>
          <p className="page-subtitle">Track your complaints and civic issue reports</p>
        </div>
        <Link to="/dashboard/complaints/new">
          <AppButton>File New Complaint</AppButton>
        </Link>
      </div>

      <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Complaints" value={stats.total} icon={ClipboardIcon} gradient="blue" delay={0} />
        <StatCard title="Pending" value={stats.pending} icon={ClockIcon} gradient="amber" delay={0.1} />
        <StatCard title="In Progress" value={stats.inProgress} icon={ChartIcon} gradient="sky" delay={0.2} />
        <StatCard title="Resolved" value={stats.resolved} icon={ClipboardIcon} gradient="emerald" delay={0.3} />
      </motion.div>

      <AppCard padding={false}>
        <AppTable
          title="Recent Complaints"
          subtitle="Your latest submitted complaints"
          columns={columns}
          data={complaints}
          loading={loading}
          emptyTitle="No complaints yet"
          emptyDescription="Submit your first civic complaint to get started."
        />
      </AppCard>
    </div>
  );
}
