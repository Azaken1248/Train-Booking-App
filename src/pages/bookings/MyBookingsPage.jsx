import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faBell,
  faCircleCheck,
  faClock,
  faDownload,
  faShareNodes,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import {
  canCancelBooking,
  getAllTransactions,
  getBookingDisplayBucket,
  updateTransactionStatus,
} from "../../services/bookingFlowStorage";
import { isAuthenticated } from "../../services/authStorage";

const TAB_LABELS = {
  upcoming: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
};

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

function downloadBookingTicketPdf(booking) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFillColor(9, 17, 30);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  doc.setFillColor(15, 26, 45);
  doc.roundedRect(32, 32, pageWidth - 64, pageHeight - 64, 14, 14, "F");

  doc.setFont("helvetica", "bold");
  doc.setTextColor(97, 224, 154);
  doc.setFontSize(20);
  doc.text("BOOKING TICKET", 48, 68);

  doc.setTextColor(180, 196, 230);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(`Booking ID: ${booking.bookingId}`, 48, 90);
  doc.text(`Transaction ID: ${booking.transactionId}`, 48, 106);

  doc.setDrawColor(38, 55, 88);
  doc.line(48, 120, pageWidth - 48, 120);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(`${booking.trainNumber} - ${booking.trainName}`, 48, 148);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(165, 179, 209);
  doc.setFontSize(11);
  doc.text(`Journey Date: ${formatDate(booking.date)}`, 48, 168);
  doc.text(`From: ${booking.fromCode} (${booking.fromCity || ""})`, 48, 186);
  doc.text(`To: ${booking.toCode} (${booking.toCity || ""})`, 48, 202);
  doc.text(`Departure: ${formatTime(booking.departure)}   Arrival: ${formatTime(booking.arrival)}`, 48, 218);
  doc.text(`Duration: ${formatDuration(booking.durationMinutes)}`, 48, 234);
  doc.text(`Class: ${booking.classCode}`, 48, 250);
  doc.text(`Seats: ${(booking.seats || []).map((seat) => `${booking.coachCode}-${seat}`).join(", ")}`, 48, 266);

  doc.setDrawColor(38, 55, 88);
  doc.line(48, 282, pageWidth - 48, 282);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text("Passengers", 48, 306);

  let cursorY = 326;
  (booking.passengers || []).forEach((passenger, index) => {
    const seatText = `${booking.coachCode}-${booking.seats?.[index] ?? "--"}`;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(210, 220, 240);
    doc.setFontSize(11);
    doc.text(`${index + 1}. ${passenger.fullName || `Passenger ${index + 1}`}`, 48, cursorY);
    doc.text(`Age: ${passenger.age || "--"}   Gender: ${passenger.gender || "--"}`, 320, cursorY);
    doc.text(`Seat: ${seatText}`, 480, cursorY);
    cursorY += 20;
  });

  doc.setDrawColor(38, 55, 88);
  doc.line(48, cursorY + 8, pageWidth - 48, cursorY + 8);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text("Total Amount", 48, cursorY + 34);
  doc.text(`INR ${Number(booking.amount || 0).toLocaleString("en-IN")}`, pageWidth - 170, cursorY + 34);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(132, 149, 184);
  doc.setFontSize(10);
  doc.text("This is a system-generated e-ticket for demo booking flow.", 48, pageHeight - 46);

  doc.save(`ticket-${booking.bookingId}.pdf`);
}

function BookingCard({
  booking,
  compact,
  onDownloadTicket,
  onShare,
  onCancel,
  onRebook,
  activeAction,
}) {
  const bookingBucket = getBookingDisplayBucket(booking);
  const canCancelCurrentBooking = canCancelBooking(booking);
  const seatsLabel = (booking.seats || []).join(", ");
  const statusLabel = bookingBucket === "cancelled"
    ? "Cancelled"
    : bookingBucket === "completed"
      ? "Completed"
      : "Confirmed";

  const statusClass = bookingBucket === "cancelled"
    ? "bg-[#3d1a2a] text-[#ff8aa2]"
    : bookingBucket === "completed"
      ? "bg-[#1f2a43] text-[#a6b6d9]"
      : "bg-[#153d2b] text-[#57e296]";

  const isDownloading = activeAction?.bookingId === booking.bookingId && activeAction?.type === "download";
  const isSharing = activeAction?.bookingId === booking.bookingId && activeAction?.type === "share";
  const disableActions = isDownloading || isSharing;

  return (
    <motion.article
      className="rounded-2xl border border-[#1f2b43] bg-[#101b31]/95 p-3 min-[700px]:p-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: compact ? 0 : -3 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-gray-400">
            PNR: <span className="text-[#9eb4ff] font-semibold">{booking.bookingId}</span>
          </p>
          <p className="text-white text-base font-semibold truncate mt-1">
            {booking.trainNumber} - {booking.trainName}
          </p>
        </div>

        <p className="text-xs text-gray-500 whitespace-nowrap">{formatDate(booking.date)}</p>
      </div>

      <p className="text-xs text-gray-400">
        {booking.classCode} | {booking.coachCode}-{seatsLabel || "--"}
      </p>

      <div className="mt-3 grid grid-cols-3 items-center gap-2">
        <div>
          <p className="text-white text-2xl font-bold leading-none">{formatTime(booking.departure)}</p>
          <p className="text-gray-400 text-xs mt-1">{booking.fromCode}</p>
          <p className="text-gray-500 text-xs mt-0.5">{booking.fromCity}</p>
        </div>

        <div className="text-center">
          <p className="text-gray-400 text-xs">{formatDuration(booking.durationMinutes)}</p>
          <div className="mx-auto mt-1 h-px w-14 bg-[#2d3b5d]" />
          <p className="mt-1 text-gray-500 text-[11px]">{bookingBucket === "upcoming" ? "On Time" : "Journey Completed"}</p>
        </div>

        <div className="text-right">
          <p className="text-white text-2xl font-bold leading-none">{formatTime(booking.arrival)}</p>
          <p className="text-gray-400 text-xs mt-1">{booking.toCode}</p>
          <p className="text-gray-500 text-xs mt-0.5">{booking.toCity}</p>
        </div>
      </div>

      <div className="mt-3 border-t border-[#223252] pt-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-gray-500 text-xs">Status</p>
          <span className={`inline-flex mt-1 rounded-md px-2 py-0.5 text-xs font-semibold ${statusClass}`}>
            {statusLabel}
          </span>
        </div>

        <div className="text-right">
          <p className="text-gray-500 text-xs">Total</p>
          <p className="text-white text-2xl font-bold leading-none">₹ {Number(booking.amount || 0).toLocaleString("en-IN")}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 min-[700px]:grid-cols-4 gap-2">
        <motion.button
          type="button"
          onClick={() => onDownloadTicket(booking)}
          disabled={disableActions}
          className="rounded-lg border border-[#365286] bg-linear-to-b from-[#1d2f53] to-[#16253f] px-2.5 py-2 text-xs font-semibold text-[#dce8ff] shadow-[0_6px_16px_rgba(9,14,28,0.35)] transition-colors hover:border-[#4f75be] hover:text-white disabled:opacity-55 disabled:cursor-not-allowed"
          whileTap={{ scale: 0.98 }}
          whileHover={{ y: -1 }}
        >
          <FontAwesomeIcon icon={faDownload} className="mr-1" />
          {isDownloading ? "Downloading..." : "Download"}
        </motion.button>

        <motion.button
          type="button"
          onClick={() => onShare(booking)}
          disabled={disableActions}
          className="rounded-lg border border-[#2e4168] bg-[#151f38] px-2.5 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(9,14,28,0.35)] transition-colors hover:border-[#4f75be] hover:bg-[#1a2a49] disabled:opacity-55 disabled:cursor-not-allowed"
          whileTap={{ scale: 0.98 }}
          whileHover={{ y: -1 }}
        >
          <FontAwesomeIcon icon={faShareNodes} className="mr-1" />
          {isSharing ? "Sharing..." : "Share"}
        </motion.button>

        {bookingBucket === "upcoming" && (
          <motion.button
            type="button"
            onClick={() => onCancel(booking)}
            disabled={!canCancelCurrentBooking}
            className={`rounded-lg border px-2.5 py-2 text-xs font-semibold ${canCancelCurrentBooking ? "border-[#522d42] bg-[#2a1522] text-[#ff8aa2]" : "border-[#38465f] bg-[#1a243a] text-[#8190ac] cursor-not-allowed opacity-80"}`}
            whileTap={{ scale: 0.98 }}
            whileHover={{ y: -1 }}
          >
            {canCancelCurrentBooking ? "Cancel" : "Cancel Locked"}
          </motion.button>
        )}

        {bookingBucket !== "upcoming" && (
          <motion.button
            type="button"
            onClick={() => onRebook(booking)}
            className="rounded-lg border border-[#355089] bg-[#172741] px-2.5 py-2 text-xs font-semibold text-[#9eb4ff]"
            whileTap={{ scale: 0.98 }}
            whileHover={{ y: -1 }}
          >
            Rebook
          </motion.button>
        )}
      </div>
    </motion.article>
  );
}

function MyBookingsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("upcoming");
  const [bookings, setBookings] = useState([]);
  const [notice, setNotice] = useState("");
  const [activeAction, setActiveAction] = useState({ bookingId: "", type: "" });

  useEffect(() => {
    if (!isAuthenticated()) {
      const params = new URLSearchParams();
      params.set("next", `${location.pathname}${location.search}`);
      params.set("reason", "bookings-access");
      navigate(`/login?${params.toString()}`, { replace: true });
      return;
    }

    setBookings(getAllTransactions());
  }, [navigate, location.pathname, location.search]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      setNotice("");
    }, 2800);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [notice]);

  const groupedBookings = useMemo(() => {
    const grouped = {
      upcoming: [],
      completed: [],
      cancelled: [],
    };

    bookings.forEach((booking) => {
      const bucket = getBookingDisplayBucket(booking);
      grouped[bucket].push(booking);
    });

    return grouped;
  }, [bookings]);

  useEffect(() => {
    if (groupedBookings[activeTab]?.length > 0) {
      return;
    }

    const firstNonEmptyTab = ["upcoming", "completed", "cancelled"].find((tabKey) => groupedBookings[tabKey].length > 0);
    if (firstNonEmptyTab) {
      setActiveTab(firstNonEmptyTab);
    }
  }, [groupedBookings, activeTab]);

  const visibleBookings = groupedBookings[activeTab] || [];

  const totalAmount = useMemo(() => (
    visibleBookings.reduce((sum, booking) => sum + Number(booking.amount || 0), 0)
  ), [visibleBookings]);

  const handleDownloadTicket = (booking) => {
    setActiveAction({ bookingId: booking.bookingId, type: "download" });

    try {
      downloadBookingTicketPdf(booking);
      setNotice(`Ticket ${booking.bookingId} downloaded.`);
    } catch {
      setNotice("Unable to download ticket right now.");
    } finally {
      setActiveAction({ bookingId: "", type: "" });
    }
  };

  const handleShareBooking = async (booking) => {
    setActiveAction({ bookingId: booking.bookingId, type: "share" });

    const shareUrl = `${window.location.origin}/booking/confirmed/${booking.bookingId}`;
    const shareTitle = `Railway Booking ${booking.bookingId}`;
    const shareText = `${booking.trainNumber} ${booking.fromCode} to ${booking.toCode} on ${formatDate(booking.date)}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        setNotice("Booking shared.");
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setNotice("Booking link copied to clipboard.");
        return;
      }

      window.prompt("Copy this booking link", shareUrl);
      setNotice("Booking link ready to share.");
    } catch {
      setNotice("Unable to share right now.");
    } finally {
      setActiveAction({ bookingId: "", type: "" });
    }
  };

  const handleCancelBooking = (booking) => {
    if (!canCancelBooking(booking)) {
      setNotice("Cancellation is only allowed more than 24 hours before departure.");
      return;
    }

    const shouldCancel = window.confirm("Cancel this booking? This action can be changed by rebooking.");
    if (!shouldCancel) {
      return;
    }

    const updated = updateTransactionStatus(booking.bookingId, "cancelled");
    if (!updated) {
      setNotice("Unable to cancel booking right now. Cancellation closes 24 hours before departure.");
      return;
    }

    setBookings(getAllTransactions());
    setNotice(`Booking ${booking.bookingId} has been cancelled.`);
  };

  const handleRebook = (booking) => {
    const params = new URLSearchParams();
    if (booking.fromCode) {
      params.set("from", booking.fromCode);
    }
    if (booking.toCode) {
      params.set("to", booking.toCode);
    }
    params.set("date", booking.date || new Date().toISOString().slice(0, 10));
    if (booking.classCode) {
      params.set("class", booking.classCode);
    }

    navigate(`/trains?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
      <div className="mx-auto w-full max-w-330">
        <motion.div
          className="min-[1100px]:hidden mb-3"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="text-gray-200 hover:text-white transition-colors"
            >
              <FontAwesomeIcon icon={faArrowLeft} />
            </button>
            <h1 className="text-white text-lg font-semibold">My Bookings</h1>
            <button type="button" className="text-gray-200 hover:text-white transition-colors">
              <FontAwesomeIcon icon={faBell} />
            </button>
          </div>

          <div className="rounded-xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-1.5 grid grid-cols-3 gap-1.5">
            {Object.entries(TAB_LABELS).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors ${activeTab === tabKey ? "bg-[#5b44ea] text-white" : "text-gray-400 bg-[#111d34]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="hidden min-[1100px]:grid grid-cols-[minmax(0,1fr)_320px] gap-4 mb-4"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h1 className="text-white text-2xl font-semibold">My Bookings</h1>
                <p className="text-gray-500 text-sm mt-1">Manage your trips, tickets, and status updates.</p>
              </div>
              <div className="text-right">
                <p className="text-gray-500 text-xs">Showing</p>
                <p className="text-white text-lg font-semibold">{TAB_LABELS[activeTab]}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {Object.entries(TAB_LABELS).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`rounded-lg py-2 text-sm font-semibold transition-colors ${activeTab === tabKey ? "bg-[#5b44ea] text-white" : "text-gray-400 bg-[#111d34] border border-[#24314d]"}`}
                >
                  {label} ({groupedBookings[tabKey].length})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4">
              <p className="text-gray-400 text-xs">Visible Booking Value</p>
              <p className="text-white text-3xl font-bold mt-1">₹ {totalAmount.toLocaleString("en-IN")}</p>
              <p className="text-gray-500 text-xs mt-1">{visibleBookings.length} bookings in {TAB_LABELS[activeTab].toLowerCase()}</p>
            </div>

            <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4">
              <div className="flex items-center gap-2 text-[#57e296] text-sm font-semibold">
                <FontAwesomeIcon icon={faCircleCheck} />
                <span>Travel Insights</span>
              </div>
              <p className="text-gray-400 text-sm mt-2">Bookings move to Completed automatically after departure time, while Cancelled stays separated for easy tracking.</p>
            </div>
          </div>
        </motion.div>

        {notice && (
          <motion.div
            className="mb-3 rounded-xl border border-[#244066] bg-[#11203a] px-3 py-2 text-xs text-[#a6c4ff]"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {notice}
          </motion.div>
        )}

        {visibleBookings.length === 0 ? (
          <motion.div
            className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-6 text-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-white text-lg font-semibold">No {TAB_LABELS[activeTab].toLowerCase()} bookings</p>
            <p className="text-gray-500 text-sm mt-1">Book a journey to see it appear here.</p>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="mt-4 rounded-lg bg-[#5b44ea] px-4 py-2 text-white font-semibold"
            >
              Explore Trains
            </button>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {visibleBookings.map((booking) => (
              <BookingCard
                key={booking.bookingId}
                booking={booking}
                compact={false}
                onDownloadTicket={handleDownloadTicket}
                onShare={handleShareBooking}
                onCancel={handleCancelBooking}
                onRebook={handleRebook}
                activeAction={activeAction}
              />
            ))}
          </div>
        )}

        <div className="hidden min-[1100px]:block mt-4 rounded-xl border border-[#1f2b43] bg-[#0f1a2d]/95 px-4 py-3 text-xs text-gray-500">
          <FontAwesomeIcon icon={faClock} className="mr-1" />
          Last synced from local transaction storage. This simulates booking management API behavior.
        </div>
      </div>
    </div>
  );
}

export default MyBookingsPage;
