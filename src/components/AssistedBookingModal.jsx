import { useState } from 'react';
import { CalendarPlus, ShieldCheck, X } from 'lucide-react';
import { PUROKS, SERVICES, TIME_SLOTS, TODAY_ISO } from '../data/mockData';

export default function AssistedBookingModal({
  isOpen,
  onClose,
  onCreateAppointment,
  getSlotsLeft,
  defaultDate = TODAY_ISO,
  defaultTimeSlot = '09:00 AM',
}) {
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Female');
  const [purok, setPurok] = useState('Purok 1');
  const [contact, setContact] = useState('');
  const [service, setService] = useState('General Consultation');
  const [date, setDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState(defaultTimeSlot);
  const [bookingMode, setBookingMode] = useState('Walk-in');
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const slotsLeft = getSlotsLeft ? getSlotsLeft(date, service) : 5;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !age || Number(age) < 0 || Number(age) > 120) {
      setError('Please enter the resident’s full name and a valid age.');
      return;
    }
    if (!consent) {
      setError('RA 10173 scheduling consent acknowledgment is required.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onCreateAppointment({
        fullName: fullName.trim(),
        age: Number(age),
        gender,
        purok,
        contact: contact.trim() || 'Assisted Desk (No Phone)',
        service,
        date,
        timeSlot,
        status: bookingMode === 'Walk-in' ? 'Walk-in' : 'Approved',
        bookingSource: bookingMode === 'Walk-in' ? 'Walk-in' : 'Assisted',
      });

      setFullName('');
      setAge('');
      setContact('');
      setError('');
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assisted-booking-title"
    >
      <div className="glass-panel w-full max-w-xl rounded-2xl p-6 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB]/12 text-[#2563EB] flex items-center justify-center shrink-0">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="assisted-booking-title"
                className="text-lg font-bold text-[#0F172A] dark:text-white"
              >
                Assisted / Walk-in Booking
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                For Booy residents visiting in person or without internet/devices
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setBookingMode('Walk-in')}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition text-left ${
                bookingMode === 'Walk-in'
                  ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400'
                  : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-[#64748B]'
              }`}
            >
              Walk-in Arrival (Today)
            </button>
            <button
              type="button"
              onClick={() => setBookingMode('Assisted')}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition text-left ${
                bookingMode === 'Assisted'
                  ? 'border-[#14B8A6] bg-[#14B8A6]/10 text-[#0F766E] dark:text-teal-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-[#64748B]'
              }`}
            >
              Assisted Pre-Booking (Approved)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Resident Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Rosario Magno"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Age *
              </label>
              <input
                type="number"
                min="0"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="35"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Purok (Booy)
              </label>
              <select
                value={purok}
                onChange={(e) => setPurok(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {PUROKS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Mobile / Contact
              </label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="0917-xxx-xxxx"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Service
              </label>
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {SERVICES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Time Slot
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/70 px-3.5 py-2.5 text-xs">
            <span className="text-[#64748B] dark:text-slate-400">
              Live Capacity for {service} on {date}:
            </span>
            <span
              className={`font-bold ${
                slotsLeft > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }`}
            >
              {slotsLeft} slots left
            </span>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#64748B] dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
            />
            <span>
              <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-[#14B8A6]" />
              Resident provided verbal/written consent under{' '}
              <strong className="text-[#0F172A] dark:text-white">RA 10173 (Data Privacy Act)</strong>{' '}
              for barangay appointment scheduling only.
            </span>
          </label>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-sm font-semibold text-white shadow-sm transition"
            >
              {submitting ? 'Saving…' : `Save ${bookingMode} Booking`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
