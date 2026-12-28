import { useMemo } from "react";
import { format } from "date-fns";
import { turfTime } from "@/lib/bookingTime";
import { getSlots, slotEnd, toggleSlot } from "@/lib/slots";

interface Props {
  operatingHours: { open: string; close: string };
  bookedTimes?: string[]; // ["14:00", "15:00"] for the chosen date
  selectedDate: Date;
  selectedSlots: string[];
  onSelect: (times: string[]) => void;
}

export default function TimeSlotPicker({ operatingHours, bookedTimes = [], selectedDate, selectedSlots, onSelect }: Props) {
  const slots = useMemo(() => getSlots(operatingHours), [operatingHours]);
  const date = format(selectedDate, "yyyy-MM-dd");
  const isFree = (slot: string) =>
    slots.includes(slot) && !bookedTimes.includes(slot) && turfTime(date, slot) > new Date();

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
      {slots.map((slot) => {
        const isSelected = selectedSlots.includes(slot);
        const isDisabled = !isFree(slot);
        return (
          <button
            key={slot}
            type="button"
            disabled={isDisabled}
            aria-pressed={isSelected}
            onClick={() => onSelect(toggleSlot(selectedSlots, slot, isFree))}
            className={`rounded-md border px-3 py-2 text-[10px] font-semibold w-full whitespace-nowrap overflow-hidden text-ellipsis flex items-center justify-center transition-all min-h-[2.5rem]
              ${isDisabled
                ? "cursor-not-allowed bg-gray-100 text-gray-400 border-gray-200"
                : isSelected
                ? "bg-green-500 text-white border-green-500 shadow-md"
                : "hover:bg-gray-50 bg-white text-gray-700 border-gray-300 hover:border-gray-400"}
            `}
          >
            {`${slot} - ${slotEnd(slot)}`}
          </button>
        );
      })}
    </div>
  );
}
