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
      className="flex flex-col items-start gap-3 rounded-md border p-4 text-sm"
      style={{
        color: "var(--color-text)",
        backgroundColor: "var(--color-bg-secondary)",
        borderColor: "var(--color-danger)",
      }}
    >
      <p className="font-medium">Something went wrong in the {name}.</p>
      <button
        type="button"
        onClick={resetErrorBoundary}
        className="rounded-md border px-3 py-1.5 text-xs font-medium"
        style={{
          color: "var(--color-text)",
          backgroundColor: "var(--color-bg-tertiary)",
          borderColor: "var(--color-danger)",
        }}
      >
        Try again
      </button>
    </div>
  );
}
