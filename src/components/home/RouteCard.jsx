import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { motion } from "framer-motion";
import { faRightLeft, faTrain } from "@fortawesome/free-solid-svg-icons";

function RouteCard({ from, to, count, onClick }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      className="w-full text-left flex flex-col justify-center px-4 py-3 min-[1100px]:py-5 rounded-lg min-[1100px]:rounded-xl bg-[#131b2b] hover:bg-[#1a2536] transition-colors cursor-pointer border border-[#1e2a3a] min-h-21 min-[900px]:min-h-30.5"
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
    >
      <div className="flex items-center gap-2 text-white text-sm min-[700px]:text-base font-semibold min-w-0">
        <span className="truncate">{from}</span>
        <FontAwesomeIcon icon={faRightLeft} className="text-gray-500 text-[10px] md:text-xs" />
        <span className="truncate">{to}</span>
      </div>

      <div className="hidden min-[900px]:flex items-center space-x-3 mt-4">
        <div className="w-8 h-8 rounded-full bg-[#1a2536] flex items-center justify-center border border-[#253449]">
          <FontAwesomeIcon icon={faTrain} className="text-[#5b44ea] text-xs" />
        </div>
        <span className="text-gray-400 text-sm font-medium">{count} Trains</span>
      </div>
    </motion.button>
  );
}

export default RouteCard;
