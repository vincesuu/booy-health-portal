import { useMemo } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  Printer,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PUROKS, SERVICES, TODAY_ISO } from '../data/mockData';

export default function ReportsPage({ appointments, darkMode, onExportCSV }) {
  const dailySummary = useMemo(() => {
    const todays = appointments.filter((a) => a.date === TODAY_ISO);
    const completed = todays.filter((a) => a.status === 'Completed').length;
    const walkIn = todays.filter((a) => a.status === 'Walk-in').length;
    const noShow = todays.filter((a) => a.status === 'No-Show').length;
    const cancelledOrRejected = todays.filter(
      (a) => a.status === 'Cancelled' || a.status === 'Rejected'
    ).length;
    const attended = completed + walkIn;
    const denominator = attended + noShow;
    const rate = denominator > 0 ? Math.round((attended / denominator) * 100) : 100;
    return {
      totalToday: todays.length,
      completed,
      walkIn,
      noShow,
      cancelledOrRejected,
      attended,
      rate,
    };
  }, [appointments]);

  const serviceBreakdown = useMemo(() => {
    return SERVICES.map((service) => {
      const list = appointments.filter((a) => a.service === service);
      const attended = list.filter(
        (a) => a.status === 'Completed' || a.status === 'Walk-in'
      ).length;
      const noShow = list.filter((a) => a.status === 'No-Show').length;
      const pending = list.filter(
        (a) => a.status === 'Requested' || a.status === 'Approved'
      ).length;
      return {
        service,
        total: list.length,
        attended,
        noShow,
        pending,
      };
    });
  }, [appointments]);

  const attendanceByDateChart = useMemo(() => {
    const dates = [...new Set(appointments.map((a) => a.date))].sort();
    return dates.map((d) => {
      const list = appointments.filter((a) => a.date === d);
      return {
        date: d === TODAY_ISO ? `${d.slice(5)} (Today)` : d.slice(5),
        Attended: list.filter(
          (a) => a.status === 'Completed' || a.status === 'Walk-in'
        ).length,
        NoShow: list.filter((a) => a.status === 'No-Show').length,
        Scheduled: list.filter(
          (a) => a.status === 'Approved' || a.status === 'Requested'
        ).length,
      };
    });
  }, [appointments]);

  const purokBreakdown = useMemo(() => {
    return PUROKS.map((purok) => {
      const list = appointments.filter((a) => a.purok === purok);
      return {
        purok,
        total: list.length,
        completed: list.filter(
          (a) => a.status === 'Completed' || a.status === 'Walk-in'
        ).length,
        noShow: list.filter((a) => a.status === 'No-Show').length,
        highRisk: list.filter((a) => a.riskFlag === 'High Risk').length,
      };
    });
  }, [appointments]);

  const handleExportCSV = async () => {
    const exported = await onExportCSV();
    if (!exported) return;
    const csvContent = exported.content;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exported.filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <section className="solid-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
            Barangay Booy Attendance & Scheduling Reports
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Daily summary, attendance vs. no-show trends, and per-service volume (Scheduling Only)
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-white text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <Printer className="w-4 h-4 text-[#14B8A6]" />
            <span>Print Report</span>
          </button>
        </div>
      </section>

      {/* Daily Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              Today’s Total Bookings
            </span>
            <Users className="w-4 h-4 text-[#2563EB]" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#0F172A] dark:text-white">
            {dailySummary.totalToday}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            {dailySummary.cancelledOrRejected} cancelled/rejected
          </p>
        </div>

        <div className="solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              Attended Today (incl. Walk-in)
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#16A34A]">
            {dailySummary.attended}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            {dailySummary.completed} completed • {dailySummary.walkIn} walk-ins
          </p>
        </div>

        <div className="solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              No-Shows Today
            </span>
            <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#DC2626]">
            {dailySummary.noShow}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Recorded missed slots today
          </p>
        </div>

        <div className="solid-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
              Attendance Rate (Today)
            </span>
            <BarChart3 className="w-4 h-4 text-[#14B8A6]" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-[#14B8A6]">
            {dailySummary.rate}%
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Resolved visits attended vs. missed
          </p>
        </div>
      </div>

      {/* Bento Charts & Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Attendance vs No-Show Chart */}
        <section className="lg:col-span-7 solid-card p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
            Attendance vs. No-Show Comparison
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mb-4">
            Breakdown across recorded dates in Barangay Booy Health Center
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={attendanceByDateChart}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? '#1E293B' : '#E2E8F0'}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#111827' : '#FFFFFF',
                    borderColor: darkMode ? '#334155' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Attended" fill="#16A34A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Scheduled" fill="#2563EB" radius={[6, 6, 0, 0]} />
                <Bar dataKey="NoShow" name="No-Show" fill="#DC2626" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Per-Service Counts */}
        <section className="lg:col-span-5 solid-card p-5 sm:p-6">
          <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
            Per-Service Counts
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mb-4">
            Total appointments tracked by health center service
          </p>

          <div className="space-y-4">
            {serviceBreakdown.map((item) => {
              const pct = Math.round(
                (item.total / Math.max(1, appointments.length)) * 100
              );
              return (
                <div
                  key={item.service}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5"
                >
                  <div className="flex items-center justify-between text-sm font-bold text-[#0F172A] dark:text-white">
                    <span>{item.service}</span>
                    <span className="text-[#2563EB]">{item.total} total</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
                    <span>Attended: {item.attended}</span>
                    <span>Pending: {item.pending}</span>
                    <span className="text-[#DC2626] font-semibold">
                      No-Show: {item.noShow}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Purok 1-7 Summary Table */}
        <section className="lg:col-span-12 solid-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
              Purok 1–7 Attendance Summary
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  <th className="py-3 px-5">Purok</th>
                  <th className="py-3 px-5">Total Bookings</th>
                  <th className="py-3 px-5">Completed / Walk-in</th>
                  <th className="py-3 px-5">No-Show Count</th>
                  <th className="py-3 px-5">High-Risk Ref. Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {purokBreakdown.map((row) => (
                  <tr key={row.purok}>
                    <td className="py-3 px-5 font-bold text-[#0F172A] dark:text-white">
                      {row.purok}
                    </td>
                    <td className="py-3 px-5 text-[#0F172A] dark:text-slate-200">
                      {row.total}
                    </td>
                    <td className="py-3 px-5 font-semibold text-[#16A34A]">
                      {row.completed}
                    </td>
                    <td className="py-3 px-5 font-semibold text-[#DC2626]">
                      {row.noShow}
                    </td>
                    <td className="py-3 px-5 font-semibold text-[#F59E0B]">
                      {row.highRisk}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
