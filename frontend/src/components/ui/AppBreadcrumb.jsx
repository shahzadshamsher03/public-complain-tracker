import { Link } from 'react-router-dom';
import { ChevronRightIcon } from '../icons/Icons';
import { cn } from '../../utils/cn';

export default function AppBreadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <div key={item.label} className="flex items-center gap-1">
            {index > 0 && <ChevronRightIcon className="text-[var(--color-text-muted)]" />}
            {item.href && !isLast ? (
              <Link
                to={item.href}
                className="font-medium text-[var(--color-text-muted)] transition-colors hover:text-primary-600"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={cn(
                  'font-medium',
                  isLast ? 'text-[var(--color-text)]' : 'text-[var(--color-text-muted)]'
                )}
              >
                {item.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
