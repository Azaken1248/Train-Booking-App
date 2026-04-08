import { motion } from "framer-motion";

const TRAIN_CLASSES = ["1A", "2A", "3A", "SL", "2S"];
const TRAIN_TYPES = ["Express", "Superfast", "Duronto", "Rajdhani"];

function formatHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

function TrainFilterSidebar({
  selectedClasses,
  onToggleClass,
  departureRange,
  onChangeDeparture,
  priceCap,
  onChangePrice,
  selectedTypes,
  onToggleType,
  onReset,
  className = "",
  showHeader = true,
}) {
  const handleStartChange = (value) => {
    const nextStart = Math.min(value, departureRange[1] - 1);
    onChangeDeparture([nextStart, departureRange[1]]);
  };

  const handleEndChange = (value) => {
    const nextEnd = Math.max(value, departureRange[0] + 1);
    onChangeDeparture([departureRange[0], nextEnd]);
  };

  return (
    <motion.aside
      className={`rounded-2xl border border-[#1c2840] bg-[#0f1a2d]/90 p-4 ${className}`}
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      {showHeader && (
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-white text-xl font-semibold">Filters</h3>
          <button
            type="button"
            onClick={onReset}
            className="text-[#5b44ea] text-sm font-semibold hover:text-white transition-colors"
          >
            Reset
          </button>
        </div>
      )}

      <div className="mb-6">
        <h4 className="text-gray-300 text-sm font-semibold mb-3">Class</h4>
        <label className="mb-2 flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={selectedClasses.length === 0}
            onChange={onReset}
            className="accent-[#5b44ea]"
          />
          <span>All Classes</span>
        </label>
        {TRAIN_CLASSES.map((classCode) => (
          <label key={classCode} className="mb-2 flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedClasses.includes(classCode)}
              onChange={() => onToggleClass(classCode)}
              className="accent-[#5b44ea]"
            />
            <span>{classCode}</span>
          </label>
        ))}
      </div>

      <div className="mb-6">
        <h4 className="text-gray-300 text-sm font-semibold mb-3">Departure Time</h4>
        <div className="relative mb-3 h-6">
          <input
            type="range"
            min="0"
            max="23"
            value={departureRange[0]}
            onChange={(e) => handleStartChange(Number(e.target.value))}
            className="absolute top-0 w-full accent-[#5b44ea]"
          />
          <input
            type="range"
            min="1"
            max="24"
            value={departureRange[1]}
            onChange={(e) => handleEndChange(Number(e.target.value))}
            className="absolute top-0 w-full accent-[#5b44ea]"
          />
        </div>
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>{formatHour(departureRange[0])}</span>
          <span>{formatHour(departureRange[1])}</span>
        </div>
      </div>

      <div className="mb-6">
        <h4 className="text-gray-300 text-sm font-semibold mb-3">Price Range</h4>
        <input
          type="range"
          min="300"
          max="5000"
          step="50"
          value={priceCap}
          onChange={(e) => onChangePrice(Number(e.target.value))}
          className="w-full accent-[#5b44ea]"
        />
        <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
          <span>₹ 300</span>
          <span>₹ {priceCap.toLocaleString("en-IN")}</span>
        </div>
      </div>

      <div>
        <h4 className="text-gray-300 text-sm font-semibold mb-3">Train Type</h4>
        {TRAIN_TYPES.map((type) => (
          <label key={type} className="mb-2 flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedTypes.includes(type)}
              onChange={() => onToggleType(type)}
              className="accent-[#5b44ea]"
            />
            <span>{type}</span>
          </label>
        ))}
      </div>
    </motion.aside>
  );
}

export default TrainFilterSidebar;
