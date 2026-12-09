type ErrorStateProps = {
  title: string;
  message?: string | null;
  onRetry?: () => void;
};

export function ErrorState({
  title,
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 p-5"
    >
      <p className="font-semibold text-red-900">
        {title}
      </p>

      {message && (
        <p className="mt-1 break-words text-sm text-red-800">
          {message}
        </p>
      )}

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 min-h-10 rounded font-semibold text-red-900 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
        >
          Erneut versuchen
        </button>
      )}
    </div>
  );
}