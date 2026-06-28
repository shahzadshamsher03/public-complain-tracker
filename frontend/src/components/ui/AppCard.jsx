import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

export default function AppCard({
  children,
  className,
  padding = true,
  hover = false,
  gradient = false,
  ...props
}) {
  const Component = hover ? motion.div : 'div';
  const motionProps = hover
    ? { whileHover: { y: -4 }, transition: { duration: 0.2 } }
    : {};

  return (
    <Component
      className={cn(
        'rounded-2xl border bg-[var(--color-surface)] shadow-[var(--shadow-card)]',
        padding && 'p-6',
        gradient && 'gradient-mesh',
        className
      )}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
}
