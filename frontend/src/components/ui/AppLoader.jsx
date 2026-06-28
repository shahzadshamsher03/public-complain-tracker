export default function AppLoader({ text = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-4 border-[var(--color-border)]" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
      {text && <p className="text-sm font-medium text-[var(--color-text-muted)]">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface-muted)]">
        {content}
      </div>
    );
  }

  return content;
}
