export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const btn =
    "border border-stone-300 px-4 py-2 text-sm transition hover:border-stone-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-300";

  return (
    <div className="mt-12 flex items-center justify-center gap-4">
      <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="text-sm text-stone-600">
        Page {page} of {totalPages}
      </span>
      <button className={btn} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  );
}