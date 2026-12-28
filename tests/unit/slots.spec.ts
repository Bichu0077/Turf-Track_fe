import { test, expect } from '@playwright/test';
import { getSlots, slotEnd, toggleSlot } from '@/lib/slots';

const allFree = () => true;

test('lists the hours a turf is open', () => {
  expect(getSlots({ open: '06:00', close: '09:00' })).toEqual(['06:00', '07:00', '08:00']);
  expect(getSlots({ open: '06:30', close: '09:00' })).toEqual(['07:00', '08:00']);
  expect(getSlots({ open: '00:00', close: '00:00' })).toHaveLength(24);
});

test('a turf open past midnight has slots at both ends of the day', () => {
  expect(getSlots({ open: '22:00', close: '02:00' })).toEqual(['00:00', '01:00', '22:00', '23:00']);
});

test('the last slot of the day ends at midnight', () => {
  expect(slotEnd('09:00')).toBe('10:00');
  expect(slotEnd('23:00')).toBe('00:00');
});

test('a second click selects everything in between, in order', () => {
  expect(toggleSlot([], '14:00', allFree)).toEqual(['14:00']);
  expect(toggleSlot(['14:00'], '16:00', allFree)).toEqual(['14:00', '15:00', '16:00']);
  expect(toggleSlot(['16:00'], '14:00', allFree)).toEqual(['14:00', '15:00', '16:00']);
});

test('a selection never includes a slot that is not free', () => {
  expect(toggleSlot(['14:00'], '16:00', (slot) => slot !== '15:00')).toEqual(['16:00']);
});

test('a selection never has a gap', () => {
  const selected = ['14:00', '15:00', '16:00'];
  expect(toggleSlot(selected, '16:00', allFree)).toEqual(['14:00', '15:00']);
  expect(toggleSlot(selected, '14:00', allFree)).toEqual(['15:00', '16:00']);
  expect(toggleSlot(selected, '15:00', allFree)).toEqual(['15:00']);
});
