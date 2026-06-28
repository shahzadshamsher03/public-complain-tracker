import AppBadge from './AppBadge';
import AppEmptyState from './AppEmptyState';
import AppLoader from './AppLoader';
import { cn } from '../../utils/cn';
import { SearchIcon } from '../icons/Icons';

export default function AppTable({
  title,
  subtitle,
  columns = [],
  data = [],
  loading = false,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters,
  pagination,
  onSort,
  sortKey,
  sortOrder,
  emptyTitle = 'No data found',
  emptyDescription = 'There are no records to display.',
}) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
      {(title || onSearchChange || filters) && (
        <div className="border-b border-[var(--color-border)] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              {title && <h3 className="card-title">{title}</h3>}
              {subtitle && <p className="mt-1 text-sm text-[var(--color-text-muted)]">{subtitle}</p>}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {onSearchChange && (
                <div className="relative">
                  <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input
                    type="text"
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="input-field w-full pl-10 sm:w-64"
                  />
                </div>
              )}
              {filters}
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'table-title px-5 py-3.5 text-left',
                    col.sortable && 'cursor-pointer select-none hover:text-primary-600'
                  )}
                  onClick={() => col.sortable && onSort?.(col.key)}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {col.sortable && sortKey === col.key && (
                      <span className="text-primary-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="py-16">
                  <AppLoader text="Loading data..." />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <AppEmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr
                  key={row.id || idx}
                  className="border-b border-[var(--color-border)] transition-colors last:border-0 hover:bg-[var(--color-surface-elevated)]"
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-5 py-4 text-sm text-[var(--color-text-secondary)]">
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex items-center justify-between border-t border-[var(--color-border)] px-5 py-4">
          <p className="text-sm text-[var(--color-text-muted)]">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export { AppBadge };
