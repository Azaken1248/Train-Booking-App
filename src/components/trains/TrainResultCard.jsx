import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar } from "@fortawesome/free-solid-svg-icons";

const CLASS_ORDER = ["1A", "2A", "3A", "SL", "2S"];

function formatDuration(durationMinutes) {
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function formatFare(fare) {
  return `₹ ${fare.toLocaleString("en-IN")}`;
}

function TrainResultCard({ train, journeyDate, onViewSeats }) {
  const fareEntries = CLASS_ORDER
    .map((classCode) => [classCode, train.classPrices?.[classCode]])
    .filter(([, fare]) => typeof fare === "number")
    .slice(0, 4);

  const days = Array.isArray(train.runningDays) ? train.runningDays.join(" ") : "M T W T F S S";

  return (
    <motion.article
      className="rounded-2xl border border-[#1f2b43] bg-[#101a2d]/95 p-3 min-[700px]:p-4 shadow-xl"
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
    >
      <div className="mb-2 flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm min-[700px]:text-base">
            <span className="text-[#5b7dff] font-bold shrink-0">{train.number}</span>
            <h3 className="text-white font-semibold truncate">{train.name}</h3>
          </div>
          <p className="text-gray-400 text-xs mt-1 truncate">
            {train.fromCity} to {train.toCity}
          </p>
        </div>
        <div className="flex items-center gap-1 text-[#22d36f] text-sm font-semibold shrink-0">
          <FontAwesomeIcon icon={faStar} className="text-xs" />
          <span>{train.rating.toFixed(1)}</span>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 mb-2">
        <div>
          <p className="text-white text-2xl font-bold leading-none">{train.departure}</p>
          <p className="text-gray-400 text-xs mt-1">{train.fromCode}</p>
        </div>

        <div className="flex items-center gap-2 text-gray-300 text-xs min-[700px]:text-sm">
          <div className="h-px w-10 min-[700px]:w-16 bg-[#2e3e5d]"></div>
          <span className="whitespace-nowrap">{formatDuration(train.durationMinutes)}</span>
          <div className="h-px w-10 min-[700px]:w-16 bg-[#2e3e5d]"></div>
        </div>

        <div className="text-right">
          <p className="text-white text-2xl font-bold leading-none">{train.arrival}</p>
          <p className="text-gray-400 text-xs mt-1">{train.toCode}</p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between gap-2 text-xs text-gray-400">
        <span className="tracking-widest">{days}</span>
        <span className="whitespace-nowrap">{journeyDate}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {fareEntries.map(([classCode, fare]) => (
          <div
            key={classCode}
            className="rounded-lg border border-[#263453] bg-[#182339] px-2.5 py-1 text-xs text-gray-200"
          >
            <span className="font-semibold mr-1">{classCode}</span>
            <span className="text-gray-300">{formatFare(fare)}</span>
          </div>
        ))}

        <button
          type="button"
          onClick={() => onViewSeats?.(train)}
          className="ml-auto rounded-lg bg-[#5b44ea] px-4 py-1.5 text-sm text-white font-semibold hover:opacity-90 transition-opacity"
        >
          View Seats
        </button>
      </div>
    </motion.article>
  );
}

export default TrainResultCard;
