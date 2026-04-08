import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faCircleInfo } from "@fortawesome/free-solid-svg-icons";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import CoachTabs from "../../components/seats/CoachTabs";
import SeatGrid from "../../components/seats/SeatGrid";
import SeatLegend from "../../components/seats/SeatLegend";
import SeatSummaryBar from "../../components/seats/SeatSummaryBar";
import { fetchSeatInventory, fetchTrainByNumber } from "../../services/dataService";
import { isAuthenticated } from "../../services/authStorage";
import { createPassengerFlowDraft } from "../../services/bookingFlowStorage";

const COACH_OPTIONS = ["A1", "A2", "A3", "B1", "B2", "B3", "B4"];
const FALLBACK_TRAINS = [];

function normalize(value) {
  return value?.toString().trim().toLowerCase() || "";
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

function getPrimaryFare(train, classCode) {
  if (!train?.classPrices) {
    return 0;
  }

  if (classCode && typeof train.classPrices[classCode] === "number") {
    return train.classPrices[classCode];
  }

  const fares = Object.values(train.classPrices).filter((fare) => typeof fare === "number");
  if (fares.length === 0) {
    return 0;
  }

  return Math.min(...fares);
}

function SeatSelectionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { trainNumber } = useParams();
  const [searchParams] = useSearchParams();

  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";
  const dateParam = searchParams.get("date") || "";
  const classParam = (searchParams.get("class") || "").toUpperCase();
  const hasRequiredContext = Boolean(trainNumber && fromParam && toParam && dateParam);

  const [train, setTrain] = useState(null);
  const [loadingTrain, setLoadingTrain] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [activeCoach, setActiveCoach] = useState("A1");
  const [seatRows, setSeatRows] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(true);
  const [selectedSeats, setSelectedSeats] = useState([]);

  const fromTrustedFlow = location.state?.source === "trains-page";

  useEffect(() => {
    let isMounted = true;

    const loadTrain = async () => {
      setLoadingTrain(true);
      setAccessError("");

      if (!hasRequiredContext) {
        setAccessError("Missing train details. Please re-open seat selection from train results.");
        setTrain(null);
        setLoadingTrain(false);
        return;
      }

      const parsedDate = new Date(dateParam);
      if (Number.isNaN(parsedDate.getTime())) {
        setAccessError("Journey date is invalid. Please choose your train again.");
        setTrain(null);
        setLoadingTrain(false);
        return;
      }

      if (isPastDate(dateParam)) {
        setAccessError("Journey date cannot be in the past. Please choose a future date.");
        setTrain(null);
        setLoadingTrain(false);
        return;
      }

      const result = await fetchTrainByNumber(trainNumber, FALLBACK_TRAINS);

      if (!isMounted) {
        return;
      }

      if (!result) {
        setAccessError("We could not verify this train selection.");
        setTrain(null);
        setLoadingTrain(false);
        return;
      }

      const fromMatch = normalize(result.fromCode) === normalize(fromParam)
        || normalize(result.fromCity) === normalize(fromParam);
      const toMatch = normalize(result.toCode) === normalize(toParam)
        || normalize(result.toCity) === normalize(toParam);

      if (!fromMatch || !toMatch) {
        setAccessError("Train route context is invalid for this seat view.");
        setTrain(null);
        setLoadingTrain(false);
        return;
      }

      setTrain(result);
      setLoadingTrain(false);
    };

    loadTrain();

    return () => {
      isMounted = false;
    };
  }, [trainNumber, fromParam, toParam, dateParam, hasRequiredContext]);

  useEffect(() => {
    let isMounted = true;

    const loadSeatInventory = async () => {
      if (!train?.number) {
        return;
      }

      setLoadingSeats(true);
      setSelectedSeats([]);
      const inventory = await fetchSeatInventory(train.number, activeCoach);

      if (isMounted) {
        setSeatRows(inventory.rows || []);
        setLoadingSeats(false);
      }
    };

    loadSeatInventory();

    return () => {
      isMounted = false;
    };
  }, [train, activeCoach]);

  const activeClass = useMemo(() => {
    if (!train?.classPrices) {
      return classParam || "";
    }

    if (classParam && typeof train.classPrices[classParam] === "number") {
      return classParam;
    }

    const classKeys = Object.keys(train.classPrices);
    return classKeys[0] || "";
  }, [train, classParam]);

  const farePerSeat = useMemo(() => getPrimaryFare(train, activeClass), [train, activeClass]);
  const totalFare = selectedSeats.length * farePerSeat;

  const handleToggleSeat = (seatNumber) => {
    setSelectedSeats((prev) => (
      prev.includes(seatNumber)
        ? prev.filter((item) => item !== seatNumber)
        : [...prev, seatNumber].slice(0, 4)
    ));
  };

  const handleContinueToPassengerDetails = () => {
    if (!train || selectedSeats.length === 0) {
      return;
    }

    const draft = createPassengerFlowDraft({
      trainNumber: train.number,
      trainName: train.name,
      fromCity: train.fromCity,
      toCity: train.toCity,
      departure: train.departure,
      arrival: train.arrival,
      durationMinutes: train.durationMinutes,
      fromCode: fromParam || train.fromCode,
      toCode: toParam || train.toCode,
      date: dateParam,
      classCode: activeClass || classParam,
      coachCode: activeCoach,
      selectedSeats: [...selectedSeats].sort((a, b) => a - b),
      farePerSeat,
      totalFare,
    });

    if (!draft?.flowId) {
      setAccessError("Unable to continue. Please reload and select seats again.");
      return;
    }

    const passengerParams = new URLSearchParams();
    passengerParams.set("flowId", draft.flowId);
    const nextPassengerPath = `/trains/${train.number}/passengers?${passengerParams.toString()}`;

    if (!isAuthenticated()) {
      const loginParams = new URLSearchParams();
      loginParams.set("next", nextPassengerPath);
      loginParams.set("reason", "continue-booking");

      navigate(`/login?${loginParams.toString()}`, {
        replace: false,
      });
      return;
    }

    navigate(nextPassengerPath, {
      state: {
        source: "seats-page",
      },
    });
  };

  if (loadingTrain) {
    return (
      <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
        <div className="mx-auto w-full max-w-330 rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 h-48 animate-pulse" />
      </div>
    );
  }

  if (accessError || !train) {
    return (
      <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
        <div className="mx-auto w-full max-w-xl rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-6 text-center">
          <p className="text-white text-xl font-semibold mb-2">Seat selection unavailable</p>
          <p className="text-gray-400 text-sm mb-4">{accessError || "Please select a train again from search results."}</p>
          <button
            type="button"
            onClick={() => navigate("/trains")}
            className="rounded-lg bg-[#5b44ea] px-4 py-2 text-white font-semibold"
          >
            Back to Trains
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
      <div className="mx-auto w-full max-w-330">
        <motion.div
          className="min-[1100px]:hidden mb-3 flex items-center justify-between"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="text-gray-200 hover:text-white transition-colors"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>
          <h2 className="text-white text-base font-semibold">Seat Selection</h2>
          <span className="w-4"></span>
        </motion.div>

        <motion.div
          className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4 mb-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-white text-lg min-[700px]:text-xl font-semibold truncate">{train.number} - {train.name}</h1>
              <p className="text-gray-400 text-xs min-[700px]:text-sm mt-1">
                {train.departure} ({train.fromCode}) → {train.arrival} ({train.toCode})
              </p>
              <p className="text-gray-500 text-xs mt-1">{formatDate(dateParam)} | {activeClass || "Class"}</p>
            </div>

            <button
              type="button"
              className="hidden min-[700px]:inline-flex items-center gap-1 rounded-lg border border-[#24314d] bg-[#15233e] px-3 py-1.5 text-xs text-gray-200"
            >
              <FontAwesomeIcon icon={faCircleInfo} className="text-[11px]" />
              Train Details
            </button>
          </div>

          {!fromTrustedFlow && (
            <p className="text-[11px] text-gray-500 mt-2">Secure context: loaded from verified train data source.</p>
          )}
        </motion.div>

        <motion.div
          className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut", delay: 0.05 }}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-300 text-xs min-[700px]:text-sm">
              <span>Coach</span>
              <span className="text-gray-500">|</span>
              <span>{activeCoach}</span>
            </div>
            <SeatLegend />
          </div>

          <div className="mb-3">
            <CoachTabs coaches={COACH_OPTIONS} activeCoach={activeCoach} onSelect={setActiveCoach} />
          </div>

          {loadingSeats ? (
            <div className="h-72 rounded-2xl border border-[#1f2b43] bg-[#101a2d]/95 animate-pulse" />
          ) : (
            <SeatGrid
              rows={seatRows}
              selectedSeats={selectedSeats}
              onToggleSeat={handleToggleSeat}
            />
          )}

          <div className="mt-4">
            <SeatSummaryBar
              coachCode={activeCoach}
              selectedSeats={[...selectedSeats].sort((a, b) => a - b)}
              totalFare={totalFare}
              onContinue={handleContinueToPassengerDetails}
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default SeatSelectionPage;
