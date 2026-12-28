import type { Booking } from '@/types';

// Turfs are in India, so booking times are Indian time wherever the visitor is
const INDIA_OFFSET = '+05:30';
const HOUR_MS = 60 * 60 * 1000;

export const REFUND_WINDOW_HOURS = 2;

type BookingTimes = Pick<Booking, 'bookingDate' | 'startTime' | 'endTime' | 'bookingStatus'>;

/** The moment a date (yyyy-mm-dd) and time (HH:mm) at the turf happen */
export function turfTime(date: string, time: string): Date {
  return new Date(`${date}T${time.slice(0, 5)}:00${INDIA_OFFSET}`);
}

export function hoursUntilStart(booking: BookingTimes, now = new Date()): number {
  return (turfTime(booking.bookingDate, booking.startTime).getTime() - now.getTime()) / HOUR_MS;
}

/** Whether a booking is being played, still to come, or finished. Cancelled bookings count as finished. */
export function getBookingPhase(booking: BookingTimes, now = new Date()): 'active' | 'upcoming' | 'past' {
  if (booking.bookingStatus === 'cancelled') return 'past';
  if (turfTime(booking.bookingDate, booking.startTime) > now) return 'upcoming';
  return turfTime(booking.bookingDate, booking.endTime) > now ? 'active' : 'past';
}

const sortKey = (booking: BookingTimes) => `${booking.bookingDate} ${booking.startTime}`;
export const earliestFirst = (a: BookingTimes, b: BookingTimes) => sortKey(a).localeCompare(sortKey(b));
export const latestFirst = (a: BookingTimes, b: BookingTimes) => sortKey(b).localeCompare(sortKey(a));

/** "3 days", "5 hours" or "20 minutes" until a booking starts */
export function formatTimeUntil(booking: BookingTimes, now = new Date()): string {
  const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`;
  const hours = Math.max(0, hoursUntilStart(booking, now));
  if (hours >= 24) return plural(Math.floor(hours / 24), 'day');
  if (hours >= 1) return plural(Math.floor(hours), 'hour');
  return plural(Math.floor(hours * 60), 'minute');
}
