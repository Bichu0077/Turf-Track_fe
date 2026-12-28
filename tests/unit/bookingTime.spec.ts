import { test, expect } from '@playwright/test';
import { formatTimeUntil, getBookingPhase, hoursUntilStart, turfTime } from '@/lib/bookingTime';

const at = (time: string) => new Date(`2030-01-07T${time}:00+05:30`);
const booking = { bookingDate: '2030-01-07', startTime: '18:00', endTime: '20:00', bookingStatus: 'confirmed' as const };

test('booking times are Indian time', () => {
  expect(turfTime('2030-01-07', '18:00').toISOString()).toBe('2030-01-07T12:30:00.000Z');
  expect(turfTime('2030-01-07', '18:00:00').toISOString()).toBe('2030-01-07T12:30:00.000Z');
  expect(hoursUntilStart(booking, at('16:00'))).toBe(2);
});

test('a booking is upcoming, then active, then past', () => {
  expect(getBookingPhase(booking, at('17:59'))).toBe('upcoming');
  expect(getBookingPhase(booking, at('18:00'))).toBe('active');
  expect(getBookingPhase(booking, at('19:59'))).toBe('active');
  expect(getBookingPhase(booking, at('20:00'))).toBe('past');
});

test('a booking until midnight is active in its last hour', () => {
  expect(getBookingPhase({ ...booking, startTime: '23:00', endTime: '24:00' }, at('23:30'))).toBe('active');
});

test('a cancelled booking is past even if its time has not come', () => {
  expect(getBookingPhase({ ...booking, bookingStatus: 'cancelled' }, at('08:00'))).toBe('past');
});

test('describes the time left', () => {
  expect(formatTimeUntil(booking, new Date('2030-01-04T18:00:00+05:30'))).toBe('3 days');
  expect(formatTimeUntil(booking, at('16:30'))).toBe('1 hour');
  expect(formatTimeUntil(booking, at('17:40'))).toBe('20 minutes');
  expect(formatTimeUntil(booking, at('19:00'))).toBe('0 minutes');
});
