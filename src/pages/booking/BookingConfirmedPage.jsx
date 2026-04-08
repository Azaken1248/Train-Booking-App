import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleCheck,
  faDownload,
  faHouse,
  faShareNodes,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import { getTransactionByBookingId } from "../../services/bookingFlowStorage";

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
  if (!value) {
    return "--:--";
  }

  return value;
}

function BookingConfirmedPage() {
  const navigate = useNavigate();
  const { bookingId } = useParams();

  const [transaction, setTransaction] = useState(null);
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    setTransaction(getTransactionByBookingId(bookingId));
  }, [bookingId]);

  const passengerSeatPairs = useMemo(() => {
    if (!transaction) {
      return [];
    }

    const seats = Array.isArray(transaction.seats) ? transaction.seats : [];
    const passengers = Array.isArray(transaction.passengers) ? transaction.passengers : [];

    return passengers.map((passenger, index) => ({
      name: passenger.fullName || `Passenger ${index + 1}`,
      seat: `${transaction.coachCode || "A1"}-${seats[index] ?? "--"}`,
    }));
  }, [transaction]);

  const handleDownloadTicket = () => {
    if (!transaction) {
      return;
    }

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
    doc.text("BOOKING CONFIRMED", 48, 68);

    doc.setTextColor(180, 196, 230);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Booking ID: ${transaction.bookingId}`, 48, 90);
    doc.text(`Transaction ID: ${transaction.transactionId}`, 48, 106);

    doc.setDrawColor(38, 55, 88);
    doc.line(48, 120, pageWidth - 48, 120);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(`${transaction.trainNumber} - ${transaction.trainName}`, 48, 148);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(165, 179, 209);
    doc.setFontSize(11);
    doc.text(`Journey Date: ${formatDate(transaction.date)}`, 48, 168);
    doc.text(`From: ${transaction.fromCode} (${transaction.fromCity || ""})`, 48, 186);
    doc.text(`To: ${transaction.toCode} (${transaction.toCity || ""})`, 48, 202);
    doc.text(`Departure: ${formatTime(transaction.departure)}   Arrival: ${formatTime(transaction.arrival)}`, 48, 218);
    doc.text(`Duration: ${formatDuration(transaction.durationMinutes)}`, 48, 234);
    doc.text(`Class: ${transaction.classCode}`, 48, 250);
    doc.text(`Seats: ${(transaction.seats || []).map((seat) => `${transaction.coachCode}-${seat}`).join(", ")}`, 48, 266);

    doc.setDrawColor(38, 55, 88);
    doc.line(48, 282, pageWidth - 48, 282);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text("Passengers", 48, 306);

    const passengers = Array.isArray(transaction.passengers) ? transaction.passengers : [];
    let cursorY = 326;

    passengers.forEach((passenger, index) => {
      const seatText = `${transaction.coachCode}-${transaction.seats?.[index] ?? "--"}`;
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
    doc.text(`INR ${Number(transaction.amount || 0).toLocaleString("en-IN")}`, pageWidth - 170, cursorY + 34);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(132, 149, 184);
    doc.setFontSize(10);
    doc.text("This is a system-generated e-ticket for demo booking flow.", 48, pageHeight - 46);

    doc.save(`ticket-${transaction.bookingId}.pdf`);
    setShareMessage("PDF ticket downloaded.");
  };

  const handleShare = async () => {
    const currentUrl = typeof window !== "undefined" ? window.location.href : "";

    if (!currentUrl) {
      return;
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentUrl);
        setShareMessage("Booking link copied.");
        return;
      }
    } catch {
      setShareMessage("Unable to copy link automatically.");
      return;
    }

    setShareMessage("Copy this page URL from your browser to share.");
  };

  if (!transaction) {
    return (
      <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-6 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
        <div className="mx-auto w-full max-w-xl rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-6 text-center">
          <p className="text-white text-xl font-semibold mb-2">Booking Confirmation</p>
          <p className="text-gray-400 text-sm mb-2">Booking ID: {bookingId}</p>
          <p className="text-gray-500 text-sm mb-4">This link is accessible, but details are unavailable on this device.</p>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-lg bg-[#5b44ea] px-4 py-2 text-white font-semibold"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#061020] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-6 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10 relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(900px 420px at 12% -8%, rgba(82, 104, 255, 0.22), transparent 62%), radial-gradient(820px 420px at 88% 0%, rgba(39, 201, 148, 0.2), transparent 62%), linear-gradient(165deg, #050b17 0%, #081327 45%, #040a16 100%)",
        }}
      />

      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(120, 146, 224, 0.07) 0px, rgba(120, 146, 224, 0.07) 1px, transparent 1px, transparent 36px), repeating-linear-gradient(0deg, rgba(120, 146, 224, 0.07) 0px, rgba(120, 146, 224, 0.07) 1px, transparent 1px, transparent 36px)",
        }}
      />

      <motion.div
        className="absolute -top-18 left-[8%] h-60 w-60 rounded-full bg-[#4f6cff]/20 blur-3xl pointer-events-none"
        animate={{ x: [0, 30, 0], y: [0, 12, 0] }}
        transition={{ duration: 7, ease: "easeInOut", repeat: Infinity }}
      />

      <motion.div
        className="absolute top-[14%] right-[6%] h-64 w-64 rounded-full bg-[#1dc98c]/18 blur-3xl pointer-events-none"
        animate={{ x: [0, -22, 0], y: [0, 20, 0] }}
        transition={{ duration: 8, ease: "easeInOut", repeat: Infinity }}
      />

      <motion.div
        className="absolute bottom-[8%] left-[24%] h-44 w-44 rounded-full bg-[#79a7ff]/14 blur-3xl pointer-events-none"
        animate={{ y: [0, -16, 0], x: [0, 16, 0] }}
        transition={{ duration: 9, ease: "easeInOut", repeat: Infinity }}
      />

      <div className="absolute inset-0 pointer-events-none opacity-25">
        <svg className="h-full w-full" viewBox="0 0 1200 800" preserveAspectRatio="none">
          <path d="M0,720 C240,640 460,740 700,650 C880,580 1020,610 1200,560" stroke="rgba(124, 146, 232, 0.24)" strokeWidth="2" fill="none" />
          <path d="M0,760 C220,700 470,790 710,710 C910,640 1040,690 1200,660" stroke="rgba(71, 201, 158, 0.2)" strokeWidth="2" fill="none" />
        </svg>
      </div>

      <div className="mx-auto w-full max-w-xl relative z-10">
        <motion.div
          className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/94 backdrop-blur-sm p-4 min-[700px]:p-5 shadow-[0_16px_48px_rgba(0,0,0,0.35)]"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <div className="relative flex flex-col items-center text-center">
            <motion.div
              className="absolute -top-2 h-24 w-24 rounded-full border border-[#5ee3a0]/40"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1.25, opacity: 0 }}
              transition={{ duration: 1.1, ease: "easeOut" }}
            />

            <motion.div
              className="absolute -top-2 h-24 w-24 rounded-full border border-[#7da7ff]/35"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1.45, opacity: 0 }}
              transition={{ duration: 1.25, ease: "easeOut", delay: 0.15 }}
            />

            <motion.div
              className="absolute -top-4 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(94,227,160,0.28)_0%,rgba(94,227,160,0.05)_55%,transparent_70%)]"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
            />

            <motion.div
              className="relative h-14 w-14 rounded-full bg-[#123d2f] text-[#57e296] flex items-center justify-center text-2xl shadow-[0_0_24px_rgba(87,226,150,0.45)]"
              initial={{ scale: 0.76, rotate: -10, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <FontAwesomeIcon icon={faCircleCheck} />
            </motion.div>

            <h1 className="mt-3 text-white text-2xl font-bold">Booking Confirmed!</h1>
            <p className="text-gray-400 text-sm mt-1">Your ticket has been booked successfully</p>
          </div>

          <div className="mt-4 rounded-xl border border-[#24314d] bg-[#131f38] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-white text-lg font-semibold">{transaction.bookingId}</p>
              <p className="text-gray-500 text-xs">Txn: {transaction.transactionId}</p>
            </div>

            <p className="text-gray-300 text-sm mt-2">{transaction.trainNumber} - {transaction.trainName}</p>

            <div className="mt-3 grid grid-cols-3 gap-2 items-center">
              <div>
                <p className="text-[#8fa7ff] text-lg font-bold leading-none">{transaction.departure || "--:--"}</p>
                <p className="text-gray-400 text-xs mt-1">{transaction.fromCode}</p>
                <p className="text-gray-500 text-[11px] mt-1">{transaction.fromCity || ""}</p>
              </div>

              <div className="text-center">
                <p className="text-gray-400 text-xs">{formatDuration(transaction.durationMinutes)}</p>
                <div className="mx-auto mt-1 h-px w-16 bg-[#2d3b5d]"></div>
                <p className="text-gray-500 text-[11px] mt-1">{formatDate(transaction.date)}</p>
              </div>

              <div className="text-right">
                <p className="text-[#8fa7ff] text-lg font-bold leading-none">{transaction.arrival || "--:--"}</p>
                <p className="text-gray-400 text-xs mt-1">{transaction.toCode}</p>
                <p className="text-gray-500 text-[11px] mt-1">{transaction.toCity || ""}</p>
              </div>
            </div>

            <div className="mt-3 border-t border-[#233456] pt-3">
              <p className="text-gray-300 text-xs">Passengers</p>
              <div className="mt-1 space-y-1">
                {passengerSeatPairs.map((item, index) => (
                  <div key={`${item.name}-${index}`} className="flex items-center justify-between gap-2 text-sm">
                    <p className="text-white">{index + 1}. {item.name}</p>
                    <p className="text-[#9fb3ff]">{item.seat}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 border-t border-[#233456] pt-3 flex items-center justify-between">
              <p className="text-gray-400 text-sm">Total Amount</p>
              <p className="text-white text-2xl font-bold">₹ {Number(transaction.amount || 0).toLocaleString("en-IN")}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <motion.button
              type="button"
              onClick={handleDownloadTicket}
              className="rounded-xl bg-[#5139e6] py-2.5 text-white text-sm font-semibold"
              whileTap={{ scale: 0.98 }}
            >
              <FontAwesomeIcon icon={faDownload} className="mr-2" />
              Download Ticket
            </motion.button>

            <motion.button
              type="button"
              onClick={handleShare}
              className="rounded-xl border border-[#2c3b5f] bg-[#121d34] py-2.5 text-white text-sm font-semibold"
              whileTap={{ scale: 0.98 }}
            >
              <FontAwesomeIcon icon={faShareNodes} className="mr-2" />
              Share
            </motion.button>
          </div>

          {shareMessage && <p className="mt-3 text-center text-xs text-[#7fe4ac]">{shareMessage}</p>}

          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-3 w-full rounded-xl border border-[#2c3b5f] bg-[#111a2f] py-2 text-gray-200 text-sm font-semibold"
          >
            <FontAwesomeIcon icon={faHouse} className="mr-2" />
            Back to Home
          </button>
        </motion.div>
      </div>
    </div>
  );
}

export default BookingConfirmedPage;
