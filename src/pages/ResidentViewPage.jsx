import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import useServiceQuery from '../hooks/useServiceQuery';
import { getSlots, slotsLeft, timeSlotsLeft, slotBlockReason } from '../services/appointmentService';
import { PUROKS, SERVICES, TIME_SLOTS, TODAY_ISO } from '../data/mockData';

const STEPS = [
  { id: 1, label: 'Resident Info' },
  { id: 2, label: 'Service' },
  { id: 3, label: 'Date & Slot' },
  { id: 4, label: 'Consent & Submit' },
];

export default function ResidentViewPage({
  resident,
  bookingContext,
  appointments,
  weekSchedule,
  getSlotsLeft,
  getTimeSlotRemaining,
  getBlockReason,
  onCreateResidentBooking,
  onRescheduleAppointment,
  onRequestCancelAppointment,
}) {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(resident?.fullName || '');
  const [age, setAge] = useState(String(resident?.age ?? ''));
  const [gender, setGender] = useState(resident?.gender || 'Female');
  const [purok, setPurok] = useState(resident?.purok || 'Purok 1');
  const [contact, setContact] = useState(resident?.contact || '');
  const [service, setService] = useState(bookingContext?.service || 'General Consultation');
  const [date, setDate] = useState(bookingContext?.date || weekSchedule.find((day) => day.date > TODAY_ISO)?.date || TODAY_ISO);
  const [timeSlot, setTimeSlot] = useState(bookingContext?.time_slot || '09:00 AM');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedBanner, setSubmittedBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState(TODAY_ISO);
  const [newTimeSlot, setNewTimeSlot] = useState('09:30 AM');
  const rescheduleSlots = useServiceQuery(getSlots, { excludeAppointmentId: rescheduleTarget?.id }, Boolean(rescheduleTarget));

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (['resident-booking', 'my-appointments'].includes(id)) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, []);

  // The service returns only records linked to this resident session's ID.
  const myAppointments = appointments;

  const upcomingDates = useMemo(
    () => weekSchedule.filter((d) => d.date >= TODAY_ISO),
    [weekSchedule]
  );

  const slotsLeftForSelection = getSlotsLeft(date, service);

  const handleNext = () => {
    setFormError('');
    if (step === 1) {
      if (!fullName.trim() || !age || Number(age) < 0 || Number(age) > 120) {
        setFormError('Please enter your Full Name and a valid Age.');
        return;
      }
    }
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleBack = () => {
    setFormError('');
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (step < 4) { handleNext(); return; }
    if (!consent) {
      setFormError('Please check the RA 10173 Data Privacy consent box to submit your request.');
      return;
    }
    if (slotsLeftForSelection <= 0) {
      setFormError('No slots remaining for this service on the selected date. Please pick another date.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await onCreateResidentBooking({
        ...(bookingContext?.valid ? { announcement_id: bookingContext.announcement_id } : {}),
        fullName: fullName.trim(),
        age: Number(age),
        gender,
        purok,
        contact: contact.trim() || 'Not provided',
        service,
        date,
        timeSlot,
        status: 'Requested',
        bookingSource: 'Resident Self-Book',
      });

      setSubmittedBanner(
        `Appointment request submitted for ${date} at ${timeSlot} (${service}). Status: Requested.`
      );
      setConsent(false);
      setStep(1);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openReschedule = (apt) => {
    setRescheduleTarget(apt);
    setRescheduleError('');
    setNewDate(apt.date >= TODAY_ISO ? apt.date : TODAY_ISO);
    setNewTimeSlot(apt.timeSlot);
  };

  const confirmReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setRescheduling(true);
    setRescheduleError('');
    try {
      await onRescheduleAppointment(rescheduleTarget.id, newDate, newTimeSlot);
      setRescheduleTarget(null);
    } catch (error) {
      setRescheduleError(error.message);
    } finally {
      setRescheduling(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Step-by-Step Mobile-First Booking Form (7 cols) */}
      <section id="resident-booking" tabIndex="-1" className="lg:col-span-7 solid-card p-5 sm:p-6 scroll-mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Book a Health Center Visit
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Simple 4-step booking for Barangay Booy residents (Puroks 1–7)
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#14B8A6]/12 text-[#0F766E] dark:text-teal-300">
            Step {step} of 4
          </span>
        </div>

        {/* Stepper Progress */}
        <div className="grid grid-cols-4 gap-2 my-5">
          {STEPS.map((s) => {
            const active = s.id === step;
            const done = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) setStep(s.id);
                }}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-left transition ${
                  active
                    ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400'
                    : done
                    ? 'border-[#16A34A]/40 bg-[#16A34A]/10 text-[#16A34A]'
                    : 'border-slate-200 dark:border-slate-800 text-[#64748B] dark:text-slate-400'
                }`}
              >
                <p className="text-[11px] font-bold">Step {s.id}</p>
                <p className="text-xs font-semibold truncate">{s.label}</p>
              </button>
            );
          })}
        </div>

        {submittedBanner && (
          <div className="mb-4 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/30 p-3.5 flex items-start gap-2.5 text-xs font-medium text-[#16A34A] dark:text-green-400">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submittedBanner}</span>
          </div>
        )}

        {formError && (
          <div className="mb-4 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 p-3.5 text-xs font-medium text-[#DC2626]">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmitBooking} className="space-y-5">
          {bookingContext && <div className="booking-announcement-context" role="status">
            {bookingContext.valid && <><p className="font-bold">Booking from: {bookingContext.title}</p><p className="mt-1">Event date: {bookingContext.event_date} · Suggested service: {bookingContext.service}</p></>}
            <p className="mt-1">{bookingContext.message}</p>
            <Link to="/resident#resident-booking" className="inline-flex min-h-[36px] items-center mt-1 font-semibold underline underline-offset-2">Clear event selection</Link>
          </div>}
          {step !== 3 && getBlockReason(date, service, timeSlot) && <p role="alert" className="resident-block-notice">
            Booking unavailable: {getBlockReason(date, service, timeSlot)}. Return to Date &amp; Slot to choose an available period.
          </p>}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-base text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                    Age *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-base text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                    Purok (Booy)
                  </label>
                  <select
                    value={purok}
                    onChange={(e) => setPurok(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {PUROKS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                  Mobile Number (for SMS Reminders)
                </label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="09XX-XXX-XXXX"
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-base text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200">
                Choose the service you are booking for:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SERVICES.map((srv) => {
                  const selected = service === srv;
                  const remaining = getSlotsLeft(date, srv);
                  return (
                    <button
                      key={srv}
                      type="button"
                      onClick={() => setService(srv)}
                      className={`min-h-[68px] p-4 rounded-xl border text-left transition flex flex-col justify-between ${
                        selected
                          ? 'border-[#2563EB] bg-[#2563EB]/10 ring-1 ring-[#2563EB]'
                          : 'border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-sm font-bold text-[#0F172A] dark:text-white">
                        {srv}
                      </span>
                      <span
                        className={`text-xs font-semibold mt-1 ${
                          remaining > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }`}
                      >
                        {remaining} slots left on {date}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {getBlockReason(date, service, timeSlot) && <p role="alert" className="resident-block-notice">
                Booking unavailable: {getBlockReason(date, service, timeSlot)}. Choose another available date or slot.
              </p>}
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-2">
                  Select Date (Live Availability for {service})
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {upcomingDates.map((d) => {
                    const left = getSlotsLeft(d.date, service);
                    const selected = date === d.date;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        disabled={left <= 0}
                        title={getBlockReason(d.date, service) || undefined}
                        onClick={() => setDate(d.date)}
                        className={`min-h-[56px] p-3.5 rounded-xl border text-left transition ${
                          selected
                            ? 'border-[#2563EB] bg-[#2563EB]/10 ring-1 ring-[#2563EB]'
                            : 'border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                          {d.dayLabel}
                        </p>
                        <p
                          className={`text-xs font-semibold mt-1 ${
                            left > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {left} slots left
                        </p>
                        {getBlockReason(d.date, service) && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{getBlockReason(d.date, service)}</p>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-2">
                  Select Preferred Time Slot
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const slotRemaining = getTimeSlotRemaining(date, slot, service);
                    const selected = timeSlot === slot;
                    const full = slotRemaining <= 0;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={full}
                        onClick={() => setTimeSlot(slot)}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition ${
                          full
                            ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/40 text-slate-400 cursor-not-allowed'
                            : selected
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]'
                        }`}
                      >
                        <div className="text-xs font-bold">{slot}</div>
                        <div
                          className={`text-[11px] ${
                            selected
                              ? 'text-blue-100'
                              : full
                              ? 'text-slate-400'
                              : 'text-[#16A34A] dark:text-green-400'
                          }`}
                        >
                          {getBlockReason(date, service, slot) || (full ? '0 slots left' : `${slotRemaining} slots left`)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Review Appointment Request
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Resident:{' '}
                    <strong className="text-[#0F172A] dark:text-white">
                      {fullName} ({age}, {gender})
                    </strong>
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Address:{' '}
                    <strong className="text-[#0F172A] dark:text-white">
                      {purok}, Brgy. Booy
                    </strong>
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Service:{' '}
                    <strong className="text-[#0F172A] dark:text-white">{service}</strong>
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Schedule:{' '}
                    <strong className="text-[#2563EB] dark:text-blue-400">
                      {date} at {timeSlot}
                    </strong>
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span className="text-xs leading-relaxed text-[#0F172A] dark:text-slate-200">
                  <ShieldCheck className="w-4 h-4 inline mr-1 text-[#14B8A6]" />
                  <strong>RA 10173 Data Privacy Consent:</strong> I consent to Booy Barangay
                  Health Center storing my name, age, Purok, and contact details strictly for
                  appointment scheduling and attendance reminders.
                </span>
              </label>
            </div>
          )}

          {/* Step Navigation Buttons (>=44px tap targets) */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-[#0F172A] dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-1.5 transition"
              >
                Continue
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || slotsLeftForSelection <= 0 || getTimeSlotRemaining(date, timeSlot, service) <= 0}
                className="min-h-[44px] px-6 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-sm font-bold inline-flex items-center gap-2 transition shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Saving Request…' : 'Submit Appointment Request'}
              </button>
            )}
          </div>
        </form>
      </section>

      {/* My Appointments Status Tracker (5 cols) */}
      <section id="my-appointments" tabIndex="-1" className="lg:col-span-5 solid-card p-5 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#14B8A6]" />
            <div>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                My Appointments
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Live status tracker for {resident?.fullName || 'Resident'}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-slate-200">
            {myAppointments.length} total
          </span>
        </div>

        <div className="mt-4 space-y-3 flex-1">
          {myAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-[#64748B]">
              No appointments found yet. Use the form to book a slot.
            </div>
          ) : (
            myAppointments.map((apt) => {
              const canModify = apt.status === 'Requested' || apt.status === 'Approved';
              return (
                <div
                  key={apt.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                        {apt.service}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {apt.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {apt.timeSlot}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          {apt.purok}
                        </span>
                      </div>
                    </div>
                    <StatusBadge label={apt.status} size="xs" />
                  </div>

                  {canModify && (
                    <>
                    {apt.unavailability_reason && <div className="resident-block-notice notice-attention" role="status">
                      <p className="font-bold inline-flex items-center gap-2"><span className="notice-live-dot" aria-hidden="true" />Urgent scheduling notice</p>
                      <p className="mt-1">{apt.unavailability_reason}</p>
                      <p className="mt-1">Your booking is still on record. Please use Reschedule below or contact your BHW.</p>
                    </div>}
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => openReschedule(apt)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#2563EB]/15 transition"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestCancelAppointment(apt)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-red-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DC2626]/15 transition"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Reschedule Glassmorphic Modal */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-title"
        >
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="reschedule-title"
                  className="text-base font-bold text-[#0F172A] dark:text-white"
                >
                  Reschedule Appointment
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  {rescheduleTarget.service} • Current: {rescheduleTarget.date} at{' '}
                  {rescheduleTarget.timeSlot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-200/60 dark:hover:bg-slate-800"
                aria-label="Close reschedule modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={confirmReschedule} className="mt-4 space-y-4">
              {rescheduleError && <p role="alert" className="text-xs text-[#DC2626]">{rescheduleError}</p>}
              {rescheduleSlots.error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {rescheduleSlots.error.message} <button type="button" className="underline" onClick={rescheduleSlots.retry}>Try again</button>
              </p>}
              {slotBlockReason(rescheduleSlots.data, newDate, rescheduleTarget.service, newTimeSlot) &&
                <p className="resident-block-notice">{slotBlockReason(rescheduleSlots.data, newDate, rescheduleTarget.service, newTimeSlot)}</p>}
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  New Date
                </label>
                <select
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white"
                >
                  {upcomingDates.map((d) => (
                    <option key={d.date} value={d.date} disabled={slotsLeft(rescheduleSlots.data, d.date, rescheduleTarget.service) <= 0}>
                      {d.dayLabel} ({slotsLeft(rescheduleSlots.data, d.date, rescheduleTarget.service)} slots left)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  New Time Slot
                </label>
                <select
                  value={newTimeSlot}
                  onChange={(e) => setNewTimeSlot(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-[#0F172A] dark:text-white"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot} disabled={timeSlotsLeft(rescheduleSlots.data, newDate, slot, rescheduleTarget.service) <= 0}>
                      {slot}{slotBlockReason(rescheduleSlots.data, newDate, rescheduleTarget.service, slot) ? ' · Unavailable' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Keep Original
                </button>
                <button
                  type="submit"
                  disabled={rescheduling || rescheduleSlots.loading || slotsLeft(rescheduleSlots.data, newDate, rescheduleTarget.service) <= 0 || timeSlotsLeft(rescheduleSlots.data, newDate, newTimeSlot, rescheduleTarget.service) <= 0}
                  className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
                >
                  {rescheduling ? 'Saving…' : 'Save New Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
