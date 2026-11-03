export default function ErrorNotice({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-6 my-3 rounded-xl border border-line bg-surface p-4 text-sm"
    >
      <p>{error.message}</p>
      <button className="mt-2 font-semibold text-brand-600" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}
