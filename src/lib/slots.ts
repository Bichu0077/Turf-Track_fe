// One-hour booking slots, named by their start time ("14:00")

const toHour = (time: string) => parseInt(time, 10);
const toTime = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/** All slots on one day, in order. A turf open past midnight has slots at both ends of the day. */
export function getSlots({ open, close }: { open: string; close: string }): string[] {
  const start = Math.ceil(toHour(open) + (parseInt(open.slice(3), 10) > 0 ? 1 : 0));
  const end = toHour(close);
  const isOpen = (hour: number) => (end > toHour(open) ? hour >= start && hour < end : hour >= start || hour < end);
  return Array.from({ length: 24 }, (_, hour) => hour).filter(isOpen).map(toTime);
}

/** The slot's end time. The last slot of the day ends at 00:00. */
export const slotEnd = (slot: string) => toTime((toHour(slot) + 1) % 24);

/**
 * The selection after a slot is clicked. It is always one unbroken run of free
 * slots, because a booking has a single start and end.
 */
export function toggleSlot(selected: string[], clicked: string, isFree: (slot: string) => boolean): string[] {
  if (selected.includes(clicked)) {
    const isEdge = clicked === selected[0] || clicked === selected[selected.length - 1];
    return isEdge ? selected.filter((slot) => slot !== clicked) : [clicked];
  }
  if (selected.length !== 1) return [clicked];

  const [from, to] = [toHour(selected[0]), toHour(clicked)].sort((a, b) => a - b);
  const range = Array.from({ length: to - from + 1 }, (_, i) => toTime(from + i));
  return range.every(isFree) ? range : [clicked];
}
