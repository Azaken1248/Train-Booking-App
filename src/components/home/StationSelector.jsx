import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchStationsData } from "../../services/dataService";

function StationSelector({ selected, onChange, placeholder, label }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const loadStations = async () => {
      setLoading(true);
      const nextStations = await fetchStationsData([]);

      if (isMounted) {
        setStations(nextStations);
        setLoading(false);
      }
    };

    loadStations();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredStations = stations.filter((station) =>
    station.name.toLowerCase().includes(searchText.toLowerCase()) ||
    station.code.toLowerCase().includes(searchText.toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (station) => {
    onChange(station);
    setIsOpen(false);
    setSearchText("");
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div
        className="flex flex-col p-3 rounded-lg cursor-pointer transition-all hover:opacity-90"
        style={{ backgroundColor: "#192434" }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <label className="block text-xs text-gray-400 mb-1 ml-1 cursor-pointer">
          {label}
        </label>

        <div className="flex items-center gap-2 px-1">
          <div className="w-1.5 h-1.5 rounded-full border border-white shrink-0 mt-0.5"></div>

          <div className="flex-1 min-w-0">
            {selected ? (
              <div className="text-white font-semibold text-sm truncate tracking-wide">
                {selected.name} <span className="text-gray-300 font-normal">({selected.code})</span>
              </div>
            ) : (
              <div className="text-gray-400 text-sm tracking-wide truncate whitespace-nowrap">{placeholder}</div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="absolute top-[105%] left-0 right-0 rounded-lg shadow-2xl z-50 max-h-64 overflow-y-auto border scrollbar-hide"
            style={{ backgroundColor: "#0b1423", borderColor: "#192434" }}
            initial={{ opacity: 0, scaleY: 0.8, y: -10 }}
            animate={{ opacity: 1, scaleY: 1, y: 0 }}
            exit={{ opacity: 0, scaleY: 0.8, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            origin="top"
          >
            <input
              type="text"
              placeholder="Search station..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full px-4 py-3 sticky top-0 text-white outline-none border-b text-sm"
              style={{ backgroundColor: "#192434", borderColor: "#5b44ea" }}
              onClick={(e) => e.stopPropagation()}
              autoFocus
            />

            {loading ? (
              <div className="px-4 py-3 text-gray-400 text-sm text-center">
                Loading stations...
              </div>
            ) : filteredStations.length > 0 ? (
              filteredStations.map((station, index) => (
                <motion.div
                  key={station.code}
                  className="px-4 py-3 hover:bg-[#192434] cursor-pointer text-white border-b border-[#192434] transition-colors"
                  onClick={() => handleSelect(station)}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.03 }}
                >
                  <div className="font-semibold text-sm">
                    {station.name}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {station.code} • {station.state}
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="px-4 py-3 text-gray-400 text-sm text-center">
                No stations found
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default StationSelector;
