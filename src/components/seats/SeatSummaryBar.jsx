import { motion } from "framer-motion";

function SeatSummaryBar({ coachCode, selectedSeats, totalFare, onContinue }) {
  const seatLabel = selectedSeats.length === 1 ? "Seat" : "Seats";

  return (
    <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <p className="text-white text-sm min-[700px]:text-base font-semibold">Selected Seats</p>
          <p className="text-gray-300 text-xs mt-1">
            {selectedSeats.length > 0
              ? `${coachCode} - ${selectedSeats.join(", ")}`
              : "No seats selected"}
          </p>
          <p className="text-gray-500 text-xs mt-1">{selectedSeats.length} {seatLabel}</p>
        </div>

        <p className="text-white text-lg min-[700px]:text-2xl font-bold">
          ₹ {totalFare.toLocaleString("en-IN")}
        </p>
      </div>

      <motion.button
        type="button"
        disabled={selectedSeats.length === 0}
        onClick={onContinue}
        className="w-full rounded-xl bg-[#5b44ea] py-2.5 text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
        whileTap={{ scale: 0.985 }}
      >
        Continue
      </motion.button>
    </div>
  );
}

export default SeatSummaryBar;
