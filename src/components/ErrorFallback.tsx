export interface ErrorFallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
  name: string;
}

export default function ErrorFallback({
  resetErrorBoundary,
  name,
}: ErrorFallbackProps) {
  return (
    <div
      role="alert"
      data-testid="error-fallback"
      className="flex flex-col items-start gap-3 rounded-md border p-4 text-sm text-fg bg-surface-secondary border-danger"
    >
      <p className="font-medium">Something went wrong in the {name}.</p>
      <button
        type="button"
        onClick={resetErrorBoundary}
        className="rounded-md border px-3 py-1.5 text-xs font-medium text-fg bg-surface-tertiary border-danger"
      >
        Try again
      </button>
    </div>
  );
}
