import { useState } from 'react';
import { useApp } from '../context/AppContext';
import useServiceQuery from '../hooks/useServiceQuery';
import { getAuditTrail } from '../services/appointmentService';
import QueryState from '../components/QueryState';
import StatusBadge from '../components/StatusBadge';

export default function AuditTrailPage() {
  const { staffSession } = useApp();
  const [page, setPage] = useState(1);
  const query = useServiceQuery(getAuditTrail, { actor: staffSession, page, pageSize: 15 });
  return (
    <section className="solid-card overflow-hidden">
      <div className="p-5 border-b border-slate-200 dark:border-slate-800">
        <h2 className="text-lg font-bold">Audit Trail</h2>
        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
          Admin access · Complete scheduling activity and status history. Entries are read-only.
        </p>
      </div>
      <QueryState query={query}>{({ items, total, page: currentPage, pageSize }) => (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-[#64748B] dark:text-slate-400">
                <tr>{['Staff / Actor', 'Appointment / Resident', 'Action', 'Previous Status', 'New Status', 'Timestamp'].map((label) =>
                  <th key={label} className="px-4 py-3 whitespace-nowrap">{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((entry) => <tr key={entry.id}>
                  <td className="px-4 py-3 font-semibold">{entry.actor}</td>
                  <td className="px-4 py-3">{entry.target}</td>
                  <td className="px-4 py-3">{entry.action}</td>
                  <td className="px-4 py-3">{entry.old_status ? <StatusBadge label={entry.old_status} size="xs" /> : entry.entity_type ? '—' : 'New booking'}</td>
                  <td className="px-4 py-3">{entry.new_status ? <StatusBadge label={entry.new_status} size="xs" /> : '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{entry.timestamp}</td>
                </tr>)}
                {!items.length && <tr><td colSpan="6" className="p-6 text-center">No audit entries yet.</td></tr>}
              </tbody>
            </table>
          </div>
          <nav aria-label="Audit Trail pagination" className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p>{total} entries · Page {currentPage} of {Math.max(1, Math.ceil(total / pageSize))}</p>
            <div className="flex gap-2">
              <button type="button" disabled={query.loading || currentPage <= 1} onClick={() => setPage(currentPage - 1)}
                className="min-h-[44px] px-3 border border-slate-300 dark:border-slate-700 rounded-xl disabled:opacity-40">Previous</button>
              <button type="button" disabled={query.loading || currentPage * pageSize >= total} onClick={() => setPage(currentPage + 1)}
                className="min-h-[44px] px-3 border border-slate-300 dark:border-slate-700 rounded-xl disabled:opacity-40">Next</button>
            </div>
          </nav>
        </>
      )}</QueryState>
    </section>
  );
}
