import { motion } from 'framer-motion';
import { GovernmentIllustration, ShieldIcon } from '../components/icons/Icons';
import { slideInLeft, slideInRight } from '../utils/animations';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen gradient-mesh">
      <div className="grid min-h-screen lg:grid-cols-2">
        <motion.div
          {...slideInLeft}
          className="relative hidden flex-col justify-between overflow-hidden gradient-primary p-12 text-white lg:flex"
        >
          <div className="absolute inset-0 opacity-10">
            <div className="absolute -left-20 -top-20 h-80 w-80 rounded-full bg-white/30 blur-3xl" />
            <div className="absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-indigo-300/20 blur-3xl" />
          </div>

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <ShieldIcon className="h-7 w-7 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium text-white/80">Government of India</p>
              <h1 className="text-xl font-bold">Public Complaint Tracker</h1>
            </div>
          </div>

          <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-12">
            <GovernmentIllustration className="mb-8 h-64 w-64 drop-shadow-2xl" />
            <h2 className="max-w-md text-center text-3xl font-bold leading-tight">
              Empowering Citizens Through Transparent Governance
            </h2>
            <p className="mt-4 max-w-md text-center text-base text-white/80">
              Report civic issues, track resolution progress, and hold authorities accountable — all in one secure platform.
            </p>
          </div>

          <div className="relative z-10 flex gap-8 text-sm text-white/70">
            <div>
              <p className="text-2xl font-bold text-white">50K+</p>
              <p>Complaints Resolved</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">24/7</p>
              <p>Portal Access</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">100%</p>
              <p>Secure & Verified</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          {...slideInRight}
          className="flex flex-col items-center justify-center px-6 py-12 sm:px-12"
        >
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary">
              <ShieldIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Government Portal</p>
              <p className="font-bold text-[var(--color-text)]">Complaint Tracker</p>
            </div>
          </div>

          {(title || subtitle) && (
            <div className="mb-8 w-full max-w-md text-center lg:text-left">
              {title && <h2 className="page-header text-2xl md:text-3xl">{title}</h2>}
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
          )}

          <div className="w-full max-w-md">{children}</div>

          <p className="mt-8 text-center text-xs text-[var(--color-text-muted)]">
            © {new Date().getFullYear()} Public Complaint Tracker. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
