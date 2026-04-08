import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faSliders, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import StationSelector from "../../components/home/StationSelector";
import TrainFilterSidebar from "../../components/trains/TrainFilterSidebar";
import TrainResultCard from "../../components/trains/TrainResultCard";
import { fetchStationsData, fetchTrainsData } from "../../services/dataService";

const SEARCH_CLASS_OPTIONS = [
  { value: "", label: "All Classes" },
  { value: "1A", label: "1A" },
  { value: "2A", label: "2A" },
  { value: "3A", label: "3A" },
  { value: "SL", label: "SL" },
  { value: "2S", label: "2S" },
];

const FALLBACK_TRAINS = [
  {
    number: "12951",
    name: "Mumbai Rajdhani",
    fromCode: "NDLS",
    fromCity: "New Delhi",
    toCode: "BCT",
    toCity: "Mumbai Central",
    departure: "16:55",
    arrival: "08:10",
    durationMinutes: 915,
    runningDays: ["M", "T", "W", "T", "F", "S", "S"],
    rating: 4.5,
    type: "Superfast",
    classPrices: {
      "1A": 3265,
      "2A": 1865,
      "3A": 665,
      SL: 565,
    },
  },
  {
    number: "22121",
    name: "LTT Superfast",
    fromCode: "NDLS",
    fromCity: "New Delhi",
    toCode: "LTT",
    toCity: "Mumbai LTT",
    departure: "20:10",
    arrival: "11:30",
    durationMinutes: 920,
    runningDays: ["M", "T", "W", "T", "F", "S", "S"],
    rating: 4.3,
    type: "Superfast",
    classPrices: {
      "2S": 450,
      "3A": 1060,
      SL: 915,
    },
  },
  {
    number: "12259",
    name: "Duronto Express",
    fromCode: "NDLS",
    fromCity: "New Delhi",
    toCode: "BCT",
    toCity: "Mumbai Central",
    departure: "22:45",
    arrival: "10:05",
    durationMinutes: 680,
    runningDays: ["M", "T", "W", "T", "F", "S", "S"],
    rating: 4.7,
    type: "Duronto",
    classPrices: {
      "1A": 3550,
      "2A": 2060,
      "3A": 1400,
    },
  },
];

function normalize(value) {
  return value?.toString().trim().toLowerCase() || "";
}

function toMinutes(timeValue) {
  const [hours, minutes] = timeValue.split(":").map(Number);
  return (hours * 60) + minutes;
}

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

function formatDate(dateValue) {
  if (!dateValue) {
    return "25 May 2024";
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return "25 May 2024";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function TrainsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";
  const dateParam = searchParams.get("date") || "";
  const classParam = (searchParams.get("class") || "").toUpperCase();

  const [trains, setTrains] = useState(FALLBACK_TRAINS);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("departure");
  const [selectedClasses, setSelectedClasses] = useState(classParam ? [classParam] : []);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [departureRange, setDepartureRange] = useState([0, 23]);
  const [priceCap, setPriceCap] = useState(5000);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [stationCatalog, setStationCatalog] = useState([]);
  const [fromSelection, setFromSelection] = useState(null);
  const [toSelection, setToSelection] = useState(null);
  const [journeyDateInput, setJourneyDateInput] = useState(dateParam || getTodayDateInput());
  const [journeyClass, setJourneyClass] = useState(classParam || "");
  const minJourneyDate = getTodayDateInput();

  useEffect(() => {
    let isMounted = true;

    const loadTrains = async () => {
      setLoading(true);
      const nextTrains = await fetchTrainsData(FALLBACK_TRAINS);

      if (isMounted) {
        setTrains(nextTrains);
        setLoading(false);
      }
    };

    loadTrains();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadStations = async () => {
      const stations = await fetchStationsData([]);
      if (isMounted) {
        setStationCatalog(stations);
      }
    };

    loadStations();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setSelectedClasses(classParam ? [classParam] : []);
    setSelectedTypes([]);
    setDepartureRange([0, 23]);
    setPriceCap(5000);
    setSortBy("departure");
  }, [classParam, fromParam, toParam, dateParam]);

  useEffect(() => {
    const resolveStation = (value) => {
      if (!value) {
        return null;
      }

      const target = normalize(value);
      const match = stationCatalog.find((station) => (
        normalize(station.code) === target || normalize(station.name) === target
      ));

      if (match) {
        return match;
      }

      return { code: value.toUpperCase(), name: value.toUpperCase(), state: "" };
    };

    setFromSelection(resolveStation(fromParam));
    setToSelection(resolveStation(toParam));
    setJourneyDateInput(dateParam || getTodayDateInput());
    setJourneyClass(classParam || "");
  }, [fromParam, toParam, dateParam, classParam, stationCatalog]);

  useEffect(() => {
    if (!mobileFiltersOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileFiltersOpen]);

  const filteredTrains = useMemo(() => {
    const result = trains.filter((train) => {
      const routeFromMatch = !fromParam || normalize(train.fromCode) === normalize(fromParam) || normalize(train.fromCity) === normalize(fromParam);
      const routeToMatch = !toParam || normalize(train.toCode) === normalize(toParam) || normalize(train.toCity) === normalize(toParam);

      if (!routeFromMatch || !routeToMatch) {
        return false;
      }

      const departureHour = Number(train.departure.split(":")[0]);
      if (departureHour < departureRange[0] || departureHour > departureRange[1]) {
        return false;
      }

      const fareValues = Object.values(train.classPrices || {}).filter((fare) => typeof fare === "number");
      const minimumFare = fareValues.length > 0 ? Math.min(...fareValues) : Number.MAX_SAFE_INTEGER;
      if (minimumFare > priceCap) {
        return false;
      }

      if (selectedClasses.length > 0) {
        const classMatch = selectedClasses.some((classCode) => typeof train.classPrices?.[classCode] === "number");
        if (!classMatch) {
          return false;
        }
      }

      if (selectedTypes.length > 0 && !selectedTypes.includes(train.type)) {
        return false;
      }

      return true;
    });

    if (sortBy === "duration") {
      return result.sort((a, b) => a.durationMinutes - b.durationMinutes);
    }

    if (sortBy === "rating") {
      return result.sort((a, b) => b.rating - a.rating);
    }

    return result.sort((a, b) => toMinutes(a.departure) - toMinutes(b.departure));
  }, [
    trains,
    fromParam,
    toParam,
    departureRange,
    priceCap,
    selectedClasses,
    selectedTypes,
    sortBy,
  ]);

  const routeLabel = fromParam && toParam
    ? `${fromParam.toUpperCase()} -> ${toParam.toUpperCase()}`
    : "All Routes";

  const resetFilters = () => {
    setSelectedClasses(classParam ? [classParam] : []);
    setSelectedTypes([]);
    setDepartureRange([0, 23]);
    setPriceCap(5000);
    setSortBy("departure");
  };

  const toggleClass = (classCode) => {
    setSelectedClasses((prev) => (
      prev.includes(classCode)
        ? prev.filter((item) => item !== classCode)
        : [...prev, classCode]
    ));
  };

  const toggleType = (type) => {
    setSelectedTypes((prev) => (
      prev.includes(type)
        ? prev.filter((item) => item !== type)
        : [...prev, type]
    ));
  };

  const handleUpdateSearch = () => {
    if (!fromSelection || !toSelection || !journeyDateInput) {
      alert("Please select source, destination, and date");
      return;
    }

    if (isPastDate(journeyDateInput)) {
      alert("Journey date cannot be in the past.");
      return;
    }

    const params = new URLSearchParams();
    params.set("from", fromSelection.code);
    params.set("to", toSelection.code);
    params.set("date", journeyDateInput);

    if (journeyClass) {
      params.set("class", journeyClass);
    }

    navigate(`/trains?${params.toString()}`);
  };

  const handleViewSeats = (train) => {
    const effectiveDate = journeyDateInput || dateParam || minJourneyDate;
    if (isPastDate(effectiveDate)) {
      alert("Journey date cannot be in the past. Please update search date.");
      return;
    }

    const params = new URLSearchParams();

    if (fromParam) {
      params.set("from", fromParam);
    } else {
      params.set("from", train.fromCode);
    }

    if (toParam) {
      params.set("to", toParam);
    } else {
      params.set("to", train.toCode);
    }

    params.set("date", effectiveDate);

    if (journeyClass) {
      params.set("class", journeyClass);
    }

    navigate(`/trains/${train.number}/seats?${params.toString()}`, {
      state: {
        source: "trains-page",
        createdAt: Date.now(),
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
      <div className="mx-auto w-full max-w-330">
        <motion.div
          className="min-[1100px]:hidden mb-4 rounded-2xl border border-[#1c2840] bg-[#0f1a2d]/90 p-3"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="text-gray-200 hover:text-white transition-colors"
            >
              <FontAwesomeIcon icon={faArrowLeft} />
            </button>
            <div className="text-center">
              <p className="text-white text-sm font-semibold">Available Trains</p>
              <p className="text-xs text-gray-400">{routeLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="text-gray-300 hover:text-white transition-colors"
            >
              <FontAwesomeIcon icon={faSliders} />
            </button>
          </div>
          <p className="text-center text-xs text-gray-400">{formatDate(dateParam)}</p>
        </motion.div>

        <div className="min-[1100px]:grid min-[1100px]:grid-cols-[280px_1fr] gap-4 min-[1100px]:gap-5 items-start">
          <div className="hidden min-[1100px]:block sticky top-24">
            <TrainFilterSidebar
              selectedClasses={selectedClasses}
              onToggleClass={toggleClass}
              departureRange={departureRange}
              onChangeDeparture={setDepartureRange}
              priceCap={priceCap}
              onChangePrice={setPriceCap}
              selectedTypes={selectedTypes}
              onToggleType={toggleType}
              onReset={resetFilters}
            />
          </div>

          <section>
            <motion.div
              className="mb-4 rounded-2xl border border-[#1c2840] bg-[#0f1a2d]/90 p-3 min-[700px]:p-4"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-white text-sm min-[700px]:text-base font-semibold">Modify Search</h3>
                <span className="text-xs text-gray-400">{routeLabel}</span>
              </div>

              <div className="grid grid-cols-1 min-[900px]:grid-cols-2 min-[1200px]:grid-cols-5 gap-2.5">
                <StationSelector
                  selected={fromSelection}
                  onChange={setFromSelection}
                  placeholder="Select origin..."
                  label="From"
                />

                <StationSelector
                  selected={toSelection}
                  onChange={setToSelection}
                  placeholder="Select destination..."
                  label="To"
                />

                <div className="rounded-lg p-2.5 min-[700px]:p-3" style={{ backgroundColor: "#192434" }}>
                  <label className="block text-xs text-gray-400 mb-1 ml-1">Journey Date</label>
                  <input
                    type="date"
                    value={journeyDateInput}
                    onChange={(e) => setJourneyDateInput(e.target.value)}
                    min={minJourneyDate}
                    className="bg-transparent text-white outline-none w-full px-1 text-xs min-[700px]:text-sm font-semibold"
                    style={{ colorScheme: "dark" }}
                  />
                </div>

                <div className="rounded-lg p-2.5 min-[700px]:p-3" style={{ backgroundColor: "#192434" }}>
                  <label className="block text-xs text-gray-400 mb-1 ml-1">Class</label>
                  <select
                    value={journeyClass}
                    onChange={(e) => setJourneyClass(e.target.value)}
                    className="bg-transparent text-white outline-none w-full px-1 text-xs min-[700px]:text-sm font-semibold"
                  >
                    {SEARCH_CLASS_OPTIONS.map((item) => (
                      <option key={item.label} value={item.value} className="bg-[#192434] text-white">
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleUpdateSearch}
                  className="rounded-lg bg-[#5b44ea] px-4 py-2.5 min-[700px]:py-3 text-white text-sm font-semibold hover:opacity-90 transition-opacity self-stretch"
                >
                  Update Search
                </button>
              </div>
            </motion.div>

            <motion.div
              className="hidden min-[1100px]:flex items-center justify-between rounded-2xl border border-[#1c2840] bg-[#0f1a2d]/90 px-4 py-3 mb-4"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <h2 className="text-white text-3xl font-bold tracking-tight">Found {filteredTrains.length} trains</h2>

              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-400">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-[#263453] bg-[#182339] px-3 py-2 text-white outline-none"
                >
                  <option value="departure">Departure</option>
                  <option value="duration">Duration</option>
                  <option value="rating">Rating</option>
                </select>
              </div>
            </motion.div>

            <motion.div
              className="min-[1100px]:hidden mb-3 flex items-center justify-between"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <p className="text-white text-sm font-semibold">{filteredTrains.length} trains found</p>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-md border border-[#263453] bg-[#182339] px-2 py-1.5 text-xs text-white outline-none"
              >
                <option value="departure">Departure</option>
                <option value="duration">Duration</option>
                <option value="rating">Rating</option>
              </select>
            </motion.div>

            <motion.div
              className="space-y-3 min-[1100px]:space-y-4"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: { staggerChildren: 0.08, delayChildren: 0.08 },
                },
              }}
            >
              {loading && trains.length === 0 && (
                Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-40 rounded-2xl border border-[#1f2b43] bg-[#101a2d]/95 animate-pulse"
                  />
                ))
              )}

              {!loading && filteredTrains.length === 0 && (
                <div className="rounded-2xl border border-[#1f2b43] bg-[#101a2d]/95 p-6 text-center">
                  <p className="text-white text-lg font-semibold">No trains found</p>
                  <p className="text-gray-400 text-sm mt-1">Try resetting filters or changing route selection.</p>
                </div>
              )}

              {filteredTrains.map((train) => (
                <motion.div
                  key={train.number}
                  variants={{
                    hidden: { opacity: 0, y: 12 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
                  }}
                >
                  <TrainResultCard
                    train={train}
                    journeyDate={formatDate(dateParam)}
                    onViewSeats={handleViewSeats}
                  />
                </motion.div>
              ))}
            </motion.div>
          </section>
        </div>
      </div>

      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            className="fixed inset-0 z-70 min-[1100px]:hidden bg-black/55"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileFiltersOpen(false)}
          >
            <motion.div
              className="absolute inset-x-0 bottom-0 max-h-[86vh] overflow-y-auto rounded-t-2xl border border-[#1c2840] bg-[#0b1423] p-3"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-white text-lg font-semibold">Filters</h3>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[#5b44ea] text-sm font-semibold hover:text-white transition-colors"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="text-gray-300 hover:text-white transition-colors"
                  >
                    <FontAwesomeIcon icon={faXmark} />
                  </button>
                </div>
              </div>

              <TrainFilterSidebar
                selectedClasses={selectedClasses}
                onToggleClass={toggleClass}
                departureRange={departureRange}
                onChangeDeparture={setDepartureRange}
                priceCap={priceCap}
                onChangePrice={setPriceCap}
                selectedTypes={selectedTypes}
                onToggleType={toggleType}
                onReset={resetFilters}
                showHeader={false}
                className="bg-transparent border-none p-0"
              />

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="mt-4 w-full rounded-lg bg-[#5b44ea] py-2.5 text-white font-semibold"
              >
                Apply Filters
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default TrainsPage;
