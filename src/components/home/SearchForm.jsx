import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faArrowsUpDown,
  faMagnifyingGlass,
  faChevronDown
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";
import StationSelector from "./StationSelector";
import { fetchTrainClassesData } from "../../services/dataService";

function getTodayDateInput() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isPastDate(dateValue) {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  const selectedDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return selectedDay < today;
}

function SearchForm() {
  const navigate = useNavigate();
  const [fromStation, setFromStation] = useState({ code: "NDLS", name: "New Delhi", state: "Delhi" });
  const [toStation, setToStation] = useState({ code: "BCT", name: "Mumbai", state: "Maharashtra" });
  const [journeyDate, setJourneyDate] = useState(getTodayDateInput());
  const [selectedClass, setSelectedClass] = useState("All Classes");
  const [trainClasses, setTrainClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const minJourneyDate = getTodayDateInput();

  useEffect(() => {
    let isMounted = true;

    const loadTrainClasses = async () => {
      setLoading(true);
      const classes = await fetchTrainClassesData([]);

      if (isMounted) {
        setTrainClasses(classes);
        setLoading(false);
      }
    };

    loadTrainClasses();

    return () => {
      isMounted = false;
    };
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  const handleSwapStations = () => {
    setFromStation(toStation);
    setToStation(fromStation);
  };

  const handleSearch = () => {
    if (!fromStation || !toStation || !journeyDate) {
      alert("Please fill in all required fields");
      return;
    }

    if (isPastDate(journeyDate)) {
      alert("Journey date cannot be in the past.");
      return;
    }

    const classToCode = {
      "AC First Class": "1A",
      "AC 2 Tier": "2A",
      "AC 3 Tier": "3A",
      "Sleeper": "SL",
      "General": "2S",
    };

    const params = new URLSearchParams();
    params.set("from", fromStation.code);
    params.set("to", toStation.code);
    params.set("date", journeyDate);

    const selectedClassCode = classToCode[selectedClass];
    if (selectedClassCode) {
      params.set("class", selectedClassCode);
    }

    navigate(`/trains?${params.toString()}`);
  };

  return (
    <motion.div
      className="rounded-lg md:rounded-xl p-3 md:p-6 w-full mx-auto shadow-2xl backdrop-blur-sm border border-white/10"
      style={{ backgroundColor: "rgba(11, 20, 35, 0.78)" }}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex flex-col gap-2 md:gap-3">

        <motion.div
          className="flex flex-col min-[1100px]:flex-row gap-2 md:gap-3 relative"
          variants={itemVariants}
        >

          <div className="flex-1">
            <StationSelector
              selected={fromStation}
              onChange={setFromStation}
              placeholder="Select origin..."
              label="From"
            />
          </div>

          <button
            onClick={handleSwapStations}
            className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 min-[1100px]:w-9 min-[1100px]:h-9 rounded-full items-center justify-center z-10 hover:bg-gray-600 transition-colors min-[1100px]:flex hidden"
            style={{ backgroundColor: "#192434", border: "4px solid #0b1423" }}
            title="Swap stations"
          >
            <FontAwesomeIcon icon={faArrowsUpDown} className="text-white text-xs md:text-sm" />
          </button>

          <div className="flex-1">
            <StationSelector
              selected={toStation}
              onChange={setToStation}
              placeholder="Select destination..."
              label="To"
            />
          </div>
        </motion.div>

        <motion.div
          className="flex flex-col min-[1100px]:flex-row gap-2 md:gap-3"
          variants={itemVariants}
        >

          <div className="flex-1 rounded-lg p-2.5 md:p-3" style={{ backgroundColor: "#192434" }}>
            <label className="block text-xs text-gray-400 mb-1 ml-1">Journey Date</label>
            <div className="flex items-center justify-between px-1 relative">
              <input
                type="date"
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                min={minJourneyDate}
                className="bg-transparent text-white outline-none w-full text-xs md:text-sm font-semibold tracking-wide relative z-10 cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:w-full"
                style={{ colorScheme: "dark" }}
              />
              <FontAwesomeIcon icon={faCalendarDays} className="text-white text-xs md:text-sm absolute right-1 z-0" />
            </div>
          </div>

          <div className="flex-1 rounded-lg p-2.5 md:p-3 relative" style={{ backgroundColor: "#192434" }}>
            <label className="block text-xs text-gray-400 mb-1 ml-1">Class</label>
            <div className="flex items-center justify-between px-1 relative">
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                disabled={loading && trainClasses.length === 0}
                className="bg-transparent text-white outline-none w-full text-xs md:text-sm font-semibold tracking-wide appearance-none cursor-pointer relative z-10"
              >
                {loading && trainClasses.length === 0 ? (
                  <option value="" className="bg-[#192434] text-white">Loading classes...</option>
                ) : trainClasses.length > 0 ? (
                  trainClasses.map((classItem) => (
                    <option key={classItem.id} value={classItem.name} className="bg-[#192434] text-white">
                      {classItem.name}
                    </option>
                  ))
                ) : (
                  <option value="" className="bg-[#192434] text-white">No classes available</option>
                )}
              </select>
              <FontAwesomeIcon icon={faChevronDown} className="text-white text-xs absolute right-1 z-0 pointer-events-none" />
            </div>
          </div>

        </motion.div>

        <motion.button
          onClick={handleSearch}
          className="w-full mt-1 min-[700px]:mt-2 min-[1100px]:mt-2 py-2.5 min-[700px]:py-3 md:py-3.5 rounded-lg font-bold text-white hover:opacity-90 transition-opacity flex items-center justify-center gap-2 text-sm min-[700px]:text-base"
          style={{ backgroundColor: "#5b44ea" }}
          variants={itemVariants}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <FontAwesomeIcon icon={faMagnifyingGlass} /> Search Trains
        </motion.button>

        <div className="h-20 min-[1100px]:h-0"></div>
      </div>
    </motion.div>
  );
}

export default SearchForm;
