import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const gradients = {
  blue: 'from-blue-500 to-blue-600',
  indigo: 'from-indigo-500 to-indigo-600',
  amber: 'from-amber-500 to-orange-500',
  sky: 'from-sky-500 to-cyan-500',
  emerald: 'from-emerald-500 to-teal-500',
  rose: 'from-rose-500 to-pink-500',
  slate: 'from-slate-500 to-slate-600',
};

export default function StatCard({ title, value, icon: Icon, gradient = 'blue', trend, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="stat-card group"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[var(--color-text-muted)]">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)]">{value}</p>
          {trend && (
            <p className={cn('mt-2 text-xs font-medium', trend.positive ? 'text-emerald-600' : 'text-red-500')}>
              {trend.positive ? '↑' : '↓'} {trend.value}
            </p>
          )}
        </div>
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg transition-transform group-hover:scale-110', gradients[gradient])}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <div className={cn('absolute -bottom-6 -right-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-10 blur-2xl', gradients[gradient])} />
    </motion.div>
  );
}
