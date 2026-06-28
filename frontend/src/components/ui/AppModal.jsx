import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import AppButton from './AppButton';

export default function AppModal({ isOpen, onClose, title, description, children, footer, size = 'md' }) {
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative w-full rounded-2xl border bg-[var(--color-surface)] p-6 shadow-[var(--shadow-elevated)]',
              sizes[size]
            )}
          >
            <div className="mb-5">
              {title && <h2 className="card-title text-xl">{title}</h2>}
              {description && <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{description}</p>}
            </div>
            <div>{children}</div>
            {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
            {!footer && (
              <div className="mt-6 flex justify-end">
                <AppButton variant="secondary" size="sm" onClick={onClose}>
                  Close
                </AppButton>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
