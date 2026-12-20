import { useId, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BOOKING_END_DATE, TODAY_ISO } from '../data/mockData';
import { localDate } from '../utils/date';

const monthOf = (date) => `${date.slice(0, 7)}-01`;
const fullDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

export default function BookingCalendar({ value, onChange, service, getAvailability }) {
  const [month, setMonth] = useState(monthOf(value >= TODAY_ISO && value <= BOOKING_END_DATE ? value : TODAY_ISO));
  const id = useId();
  const first = new Date(`${month}T12:00:00`);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((first.getDay() + count) / 7) * 7 }, (_, index) => {
    const day = index - first.getDay() + 1;
    if (day < 1 || day > count) return null;
    const date = `${month.slice(0, 8)}${String(day).padStart(2, '0')}`;
    return { date, day, ...getAvailability(date, service) };
  });
  const move = (delta) => setMonth(localDate(new Date(first.getFullYear(), first.getMonth() + delta, 1, 12)));
  const selected = getAvailability(value, service);
  const notices = cells.filter((cell) => cell && cell.reason && ['blocked', 'available'].includes(cell.status));
  return <section className="booking-calendar" aria-label="Choose appointment date">
    <div className="booking-calendar-heading">
      <button type="button" aria-label="Previous month" disabled={month <= monthOf(TODAY_ISO)} onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
      <h3 id={id} aria-live="polite">{first.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}</h3>
      <button type="button" aria-label="Next month" disabled={month >= monthOf(BOOKING_END_DATE)} onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
    </div>
    <p className="booking-calendar-range">Book from {fullDate(TODAY_ISO)} through {fullDate(BOOKING_END_DATE)}.</p>
    <table aria-labelledby={id}>
      <thead><tr>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <th key={day} scope="col">{day}</th>)}</tr></thead>
      <tbody>{Array.from({ length: cells.length / 7 }, (_, row) => <tr key={row}>
        {cells.slice(row * 7, row * 7 + 7).map((cell, index) => <td key={cell?.date || index}>
          {cell && <button type="button" disabled={cell.status !== 'available'}
            aria-pressed={value === cell.date} aria-current={cell.date === TODAY_ISO ? 'date' : undefined}
            aria-label={`${fullDate(cell.date)}. ${cell.status === 'available' ? `${cell.remaining} ${cell.remaining === 1 ? 'slot' : 'slots'} left` : cell.status}. ${cell.reason}`}
            title={cell.reason || `${cell.remaining} ${cell.remaining === 1 ? 'slot' : 'slots'} left`}
            className={`calendar-day calendar-day--${cell.status} ${cell.reason && cell.status === 'available' ? 'calendar-day--notice' : ''} ${value === cell.date ? 'calendar-day--selected' : ''}`}
            onClick={() => onChange(cell.date)}>
            <span>{cell.day}</span><span className="calendar-indicator" aria-hidden="true">{cell.reason && cell.status !== 'outside' && cell.status !== 'full' ? '!' : '•'}</span>
          </button>}
        </td>)}
      </tr>)}</tbody>
    </table>
    <div className="calendar-legend" aria-label="Calendar legend"><span>🟢 Available</span><span>● Full</span><span>🟠 Unavailable/Notice</span><span>🔵 Selected</span></div>
    <p role="status" className="calendar-selection">Selected: {fullDate(value)} · {selected.remaining} {selected.remaining === 1 ? 'slot' : 'slots'} left{selected.reason ? ` · ${selected.reason}` : ''}</p>
    {notices.length > 0 && <details className="calendar-notice-list"><summary>Unavailable dates and notices</summary><ul>{notices.map((cell) => <li key={cell.date}><strong>{fullDate(cell.date)}:</strong> {cell.reason}{cell.status === 'available' ? ' Other time slots remain available.' : ''}</li>)}</ul></details>}
  </section>;
}
