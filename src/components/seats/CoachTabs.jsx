import { motion } from "framer-motion";

function CoachTabs({ coaches, activeCoach, onSelect }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
      {coaches.map((coach) => {
        const isActive = coach === activeCoach;
        return (
          <motion.button
            key={coach}
            type="button"
            onClick={() => onSelect(coach)}
            className={`min-w-10 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              isActive
                ? "bg-[#5b44ea] border-[#5b44ea] text-white"
                : "bg-[#121d32] border-[#24314d] text-gray-300 hover:text-white"
            }`}
            whileTap={{ scale: 0.96 }}
          >
            {coach}
          </motion.button>
        );
      })}
    </div>
  );
}

export default CoachTabs;
