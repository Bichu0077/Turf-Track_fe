import { test, expect } from '@playwright/test';
import { calculateAnalytics } from '@/lib/analytics';
import { booking } from '../support/app';

const january = new Date(2030, 0, 15);

test('counts only paid, uncancelled bookings as revenue', () => {
  const result = calculateAnalytics([
    booking({ totalAmount: 1000 }),
    booking({ totalAmount: 500, paymentStatus: 'pending' }),
    booking({ totalAmount: 700, bookingStatus: 'cancelled', paymentStatus: 'refunded' }),
    booking({ totalAmount: 900, bookingDate: '2029-12-10' }),
  ], january);
  expect(result.totalBookings).toBe(2);
  expect(result.totalRevenue).toBe(1000);
  expect(result.averageBookingValue).toBe(500);
  expect(result.monthlyGrowth).toBe(100);
  expect(result.bookingStatusDistribution.map(({ status, count }) => [status, count])).toEqual([['Confirmed', 2], ['Cancelled', 1]]);
});

test('has no invalid numbers when nothing has been paid', () => {
  const result = calculateAnalytics([booking({ paymentStatus: 'pending' })], january);
  expect(result.revenueByTurf).toEqual([{ turfName: 'Green Park', revenue: 0, percentage: 0 }]);
  expect(calculateAnalytics([], january).averageBookingValue).toBe(0);
});
