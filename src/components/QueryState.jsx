export default function QueryState({ query, children }) {
  if (query.error) {
    return (
      <div role="alert" className="solid-card p-6 text-sm space-y-3">
        <p>{query.error.message || 'Unable to load scheduling data.'}</p>
        <button type="button" onClick={query.retry} className="min-h-[44px] rounded-xl bg-[#2563EB] px-4 text-white font-semibold">
          Try again
        </button>
      </div>
    );
  }
  if (!query.data) {
    return <p role="status" className="p-6 text-sm text-[#64748B] dark:text-slate-400">Loading scheduling data…</p>;
  }
  return children(query.data);
}
