import { motion } from "framer-motion";

function SeatGrid({ rows, selectedSeats, onToggleSeat }) {
  const labels = ["Lower", "Middle", "Upper", "", "Upper", "Middle", "Lower"];

  const isSelected = (seatNumber) => selectedSeats.includes(seatNumber);

  const getSeatClass = (seat) => {
    if (seat.status === "booked") {
      return "bg-[#2d3a58] text-gray-500 cursor-not-allowed";
    }

    if (isSelected(seat.number)) {
      return "bg-[#5b44ea] text-white shadow-[0_0_12px_rgba(91,68,234,0.45)]";
    }

    return "bg-[#2adf72] text-[#072313] hover:bg-[#3bee83] shadow-[0_0_10px_rgba(42,223,114,0.3)]";
  };

  const handleSeatClick = (seat) => {
    if (seat.status === "booked") {
      return;
    }
    onToggleSeat(seat.number);
  };

  return (
    <div className="rounded-2xl border border-[#1f2b43] bg-[#0d1730]/95 p-3 min-[700px]:p-4">
      <div className="mb-3 grid grid-cols-7 items-center gap-2 text-[10px] min-[700px]:text-xs text-gray-400 font-semibold">
        {labels.map((label, index) => (
          <div key={`${label}-${index}`} className={label ? "text-center" : ""}>
            {label}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {rows.map((row, rowIndex) => (
          <motion.div
            key={`row-${rowIndex}`}
            className="grid grid-cols-7 items-center gap-2"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: rowIndex * 0.03 }}
          >
            {row.left.map((seat) => (
              <button
                key={`left-${seat.number}`}
                type="button"
                onClick={() => handleSeatClick(seat)}
                className={`h-10 rounded-lg text-sm font-semibold transition-colors ${getSeatClass(seat)}`}
              >
                {seat.number}
              </button>
            ))}

            <div className="mx-auto h-10 w-full max-w-8 rounded-md bg-[#101d39] border border-[#1e2f4d]"></div>

            {row.right.map((seat) => (
              <button
                key={`right-${seat.number}`}
                type="button"
                onClick={() => handleSeatClick(seat)}
                className={`h-10 rounded-lg text-sm font-semibold transition-colors ${getSeatClass(seat)}`}
              >
                {seat.number}
              </button>
            ))}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default SeatGrid;
