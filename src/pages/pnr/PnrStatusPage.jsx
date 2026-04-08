import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCheckCircle,
  faCircleNotch,
  faMagnifyingGlass,
  faTrain,
} from "@fortawesome/free-solid-svg-icons";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getBookingDisplayBucket,
  getBookingJourneyTimestamp,
  getTransactionByPnr,
} from "../../services/bookingFlowStorage";

const CHART_PREP_WINDOW_MS = 4 * 60 * 60 * 1000;

function formatDate(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return dateValue || "Date";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDuration(durationMinutes) {
  const safeDuration = Number(durationMinutes) || 0;
  const hours = Math.floor(safeDuration / 60);
  const minutes = safeDuration % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function formatTime(value) {
  return value || "--:--";
}

function normalizePnrInput(value) {
  return value.replace(/\D/g, "").slice(0, 12);
}

function getBookingStatusLabel(booking) {
  const bucket = getBookingDisplayBucket(booking);

  if (bucket === "cancelled") {
    return "Cancelled";
  }

  if (bucket === "completed") {
    return "Completed";
  }

  return "Confirmed";
}

function getChartStatusLabel(booking) {
  const now = Date.now();
  const journeyTimestamp = getBookingJourneyTimestamp(booking);

  if (!journeyTimestamp) {
    return "Chart Pending";
  }

  if (now >= (journeyTimestamp - CHART_PREP_WINDOW_MS)) {
    return "Chart Prepared";
  }

  return "Chart Pending";
}

function PnrStatusPage() {
  const navigate = useNavigate();
  const [pnrInput, setPnrInput] = useState("");
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [checking, setChecking] = useState(false);

  const statusLabel = useMemo(() => (result ? getBookingStatusLabel(result) : ""), [result]);
  const chartLabel = useMemo(() => (result ? getChartStatusLabel(result) : ""), [result]);

  const handleCheckStatus = async () => {
    const normalizedPnr = normalizePnrInput(pnrInput);

    if (normalizedPnr.length < 7) {
      setErrorMessage("Please enter a valid PNR number.");
      setResult(null);
      return;
    }

    setChecking(true);
    setErrorMessage("");

    await new Promise((resolve) => {
      setTimeout(resolve, 260);
    });

    const booking = getTransactionByPnr(normalizedPnr);

    if (!booking) {
      setResult(null);
      setErrorMessage("No booking found for this PNR. Please verify and try again.");
      setChecking(false);
      return;
    }

    setResult(booking);
    setErrorMessage("");
    setChecking(false);
  };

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
          <h2 className="text-white text-base font-semibold">PNR Status</h2>
          <span className="w-4"></span>
        </motion.div>

        <div className="grid grid-cols-1 min-[1100px]:grid-cols-[minmax(0,1fr)_300px] gap-3 min-[1100px]:gap-4">
          <motion.section
            className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <h1 className="hidden min-[1100px]:block text-white text-2xl font-semibold mb-3">PNR Status</h1>

            <label className="block text-xs text-gray-400 mb-1 ml-1">Enter PNR Number</label>
            <div className="rounded-lg border border-[#273753] bg-[#121f38] p-2 min-[700px]:p-2.5 flex items-center gap-2">
              <input
                type="text"
                value={pnrInput}
                onChange={(event) => {
                  setPnrInput(normalizePnrInput(event.target.value));
                  setErrorMessage("");
                }}
                className="bg-transparent text-white outline-none w-full px-2 text-sm font-semibold tracking-wide"
                placeholder="Enter PNR number"
                inputMode="numeric"
              />

              <motion.button
                type="button"
                onClick={handleCheckStatus}
                disabled={checking}
                className="rounded-lg bg-[#5b44ea] px-3 min-[700px]:px-4 py-2 text-xs min-[700px]:text-sm font-semibold text-white whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
                whileTap={{ scale: 0.98 }}
              >
                {checking ? (
                  <>
                    <FontAwesomeIcon icon={faCircleNotch} spin className="mr-1" />
                    Checking
                  </>
                ) : (
                  <>
                    <FontAwesomeIcon icon={faMagnifyingGlass} className="mr-1" />
                    Check Status
                  </>
                )}
              </motion.button>
            </div>

            {errorMessage && (
              <p className="mt-2 text-xs text-[#ff8aa2]">{errorMessage}</p>
            )}

            {result && (
              <motion.div
                className="mt-3 rounded-xl border border-[#24344f] bg-[#101b31] p-3 min-[700px]:p-4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="mb-2 flex flex-wrap items-center gap-2 min-[700px]:gap-3 text-[11px] min-[700px]:text-xs">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#153d2b] px-2 py-0.5 text-[#57e296] font-semibold">
                    <FontAwesomeIcon icon={faCheckCircle} className="text-[10px]" />
                    {statusLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#1f2a43] px-2 py-0.5 text-[#9eb4ff] font-semibold">
                    {chartLabel}
                  </span>
                </div>

                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-white text-base min-[700px]:text-lg font-semibold truncate">
                      {result.trainNumber} - {result.trainName}
                    </p>
                    <p className="text-gray-500 text-xs mt-0.5">{formatDate(result.date)}</p>
                  </div>
                  <p className="text-gray-500 text-xs">PNR: {result.bookingId}</p>
                </div>

                <div className="grid grid-cols-3 items-center gap-2 mt-3">
                  <div>
                    <p className="text-white text-2xl font-bold leading-none">{formatTime(result.departure)}</p>
                    <p className="text-gray-400 text-xs mt-1">{result.fromCode}</p>
                    <p className="text-gray-500 text-xs">{result.fromCity}</p>
                  </div>

                  <div className="text-center">
                    <p className="text-gray-400 text-xs">{formatDuration(result.durationMinutes)}</p>
                    <div className="mx-auto mt-1 h-px w-14 bg-[#2d3b5d]" />
                    <p className="mt-1 text-gray-500 text-[11px]">Track: On Route</p>
                  </div>

                  <div className="text-right">
                    <p className="text-white text-2xl font-bold leading-none">{formatTime(result.arrival)}</p>
                    <p className="text-gray-400 text-xs mt-1">{result.toCode}</p>
                    <p className="text-gray-500 text-xs">{result.toCity}</p>
                  </div>
                </div>

                <div className="mt-3 border-t border-[#233456] pt-3">
                  <p className="text-gray-400 text-xs mb-1">Passengers</p>
                  <div className="space-y-1">
                    {(result.passengers || []).map((passenger, index) => (
                      <div key={passenger.id || `${passenger.fullName}-${index}`} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 text-xs min-[700px]:text-sm">
                        <p className="text-white truncate">{index + 1}. {passenger.fullName || `Passenger ${index + 1}`}</p>
                        <p className="text-[#9eb4ff] whitespace-nowrap">{result.coachCode}-{result.seats?.[index] ?? "--"}</p>
                        <span className="rounded-md bg-[#153d2b] px-2 py-0.5 text-[#57e296] text-[11px] font-semibold whitespace-nowrap">
                          {statusLabel === "Cancelled" ? "Cancelled" : "Confirmed"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.section>

          <motion.aside
            className="hidden min-[1100px]:block rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut", delay: 0.06 }}
          >
            <div className="flex items-center gap-2 text-[#9eb4ff]">
              <FontAwesomeIcon icon={faTrain} />
              <p className="text-sm font-semibold">PNR Quick Tips</p>
            </div>

            <ul className="mt-3 space-y-2 text-xs text-gray-400">
              <li>Use booking PNR shown in My Bookings or confirmation page.</li>
              <li>PNR status updates with booking state and journey timeline.</li>
              <li>Chart typically prepares a few hours before departure.</li>
            </ul>
          </motion.aside>
        </div>
      </div>
    </div>
  );
}

export default PnrStatusPage;
