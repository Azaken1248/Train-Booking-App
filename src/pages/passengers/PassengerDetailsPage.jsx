import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faPlus,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  buildEmptyPassenger,
  savePassengerFlowDraft,
  validatePassengerFlowAccess,
} from "../../services/bookingFlowStorage";
import { isAuthenticated } from "../../services/authStorage";

const GENDER_OPTIONS = ["Male", "Female", "Other"];
const BERTH_OPTIONS = [
  "No Preference",
  "Lower Berth",
  "Middle Berth",
  "Upper Berth",
  "Side Lower",
  "Side Upper",
];
const FOOD_OPTIONS = ["No Preference", "Veg Meal", "Non Veg Meal", "Jain Meal"];

const FIELD_CLASS_BASE = "mt-1 w-full rounded-lg border bg-[#121f38] px-3 py-2 text-sm text-white outline-none transition-colors placeholder:text-gray-500";

function getFieldClass(hasError) {
  return `${FIELD_CLASS_BASE} ${hasError ? "border-[#ff6b88] focus:border-[#ff6b88]" : "border-[#24314d] focus:border-[#5b44ea]"}`;
}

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

function formatSeatList(coachCode, seatNumbers) {
  if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    return "No seats selected";
  }

  return seatNumbers
    .map((seat) => `${coachCode}-${seat}`)
    .join(", ");
}

function validatePassenger(passenger) {
  const errors = {};
  const fullName = passenger.fullName?.trim() || "";
  const ageText = passenger.age?.toString().trim() || "";

  if (!fullName) {
    errors.fullName = "Full name is required.";
  } else if (fullName.length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  } else if (!/^[a-zA-Z][a-zA-Z .'-]*$/.test(fullName)) {
    errors.fullName = "Enter a valid full name.";
  }

  if (!ageText) {
    errors.age = "Age is required.";
  } else if (!/^\d+$/.test(ageText)) {
    errors.age = "Age must be a whole number.";
  } else {
    const ageValue = Number(ageText);
    if (ageValue < 1 || ageValue > 120) {
      errors.age = "Age must be between 1 and 120.";
    }
  }

  if (!GENDER_OPTIONS.includes(passenger.gender)) {
    errors.gender = "Select gender.";
  }

  if (!BERTH_OPTIONS.includes(passenger.berthPreference)) {
    errors.berthPreference = "Select berth preference.";
  }

  if (!FOOD_OPTIONS.includes(passenger.foodPreference)) {
    errors.foodPreference = "Select food preference.";
  }

  return errors;
}

function validateContact(contact) {
  const errors = {};
  const phone = contact.phone?.trim() || "";
  const email = contact.email?.trim() || "";

  if (!phone) {
    errors.phone = "Phone number is required.";
  } else {
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) {
      errors.phone = "Enter a valid 10-digit phone number.";
    }
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  return errors;
}

function PassengerDetailsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { trainNumber } = useParams();
  const [searchParams] = useSearchParams();

  const flowId = searchParams.get("flowId") || "";

  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [flowDraft, setFlowDraft] = useState(null);
  const [passengers, setPassengers] = useState([]);
  const [contact, setContact] = useState({ phone: "", email: "" });
  const [validationErrors, setValidationErrors] = useState({ passengers: [], contact: {} });
  const [formError, setFormError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fromTrustedFlow = location.state?.source === "seats-page";

  useEffect(() => {
    if (!isAuthenticated()) {
      const loginParams = new URLSearchParams();
      loginParams.set("next", `${location.pathname}${location.search}`);
      loginParams.set("reason", "continue-booking");
      navigate(`/login?${loginParams.toString()}`, { replace: true });
      return;
    }

    const validation = validatePassengerFlowAccess({ trainNumber, flowId });

    if (!validation.ok) {
      setAccessError(validation.error);
      setLoading(false);
      return;
    }

    const draft = validation.draft;
    const seatCount = draft.selectedSeats.length;
    const persistedPassengers = Array.isArray(draft.passengers) ? draft.passengers : [];

    const basePassengers = persistedPassengers.length > 0
      ? persistedPassengers.slice(0, seatCount)
      : Array.from({ length: seatCount }, (_, index) => buildEmptyPassenger(index + 1));

    const normalizedPassengers = basePassengers.map((passenger, index) => ({
      ...buildEmptyPassenger(index + 1),
      ...passenger,
      id: passenger.id || buildEmptyPassenger(index + 1).id,
    }));

    setFlowDraft(draft);
    setPassengers(normalizedPassengers);
    setContact({
      phone: draft.contact?.phone || "",
      email: draft.contact?.email || "",
    });
    setValidationErrors({
      passengers: Array.from({ length: normalizedPassengers.length }, () => ({})),
      contact: {},
    });
    setAccessError("");
    setLoading(false);
  }, [trainNumber, flowId, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!flowDraft) {
      return;
    }

    savePassengerFlowDraft({
      ...flowDraft,
      stage: "passenger-details",
      passengers,
      contact,
    });
  }, [flowDraft, passengers, contact]);

  const maxPassengers = flowDraft?.selectedSeats?.length || 1;
  const totalAmount = useMemo(() => Number(flowDraft?.totalFare) || 0, [flowDraft]);

  const handlePassengerFieldChange = (index, field, value) => {
    setFormError("");
    setSaveMessage("");

    setPassengers((prev) => prev.map((passenger, passengerIndex) => {
      if (passengerIndex !== index) {
        return passenger;
      }

      return {
        ...passenger,
        [field]: value,
      };
    }));

    setValidationErrors((prev) => {
      const nextPassengerErrors = Array.isArray(prev.passengers) ? [...prev.passengers] : [];
      const nextCurrentErrors = { ...(nextPassengerErrors[index] || {}) };

      if (nextCurrentErrors[field]) {
        delete nextCurrentErrors[field];
      }

      nextPassengerErrors[index] = nextCurrentErrors;

      return {
        ...prev,
        passengers: nextPassengerErrors,
      };
    });
  };

  const handleContactFieldChange = (field, value) => {
    setFormError("");
    setSaveMessage("");

    setContact((prev) => ({
      ...prev,
      [field]: value,
    }));

    setValidationErrors((prev) => {
      const nextContactErrors = { ...(prev.contact || {}) };
      if (nextContactErrors[field]) {
        delete nextContactErrors[field];
      }

      return {
        ...prev,
        contact: nextContactErrors,
      };
    });
  };

  const handleAddPassenger = () => {
    if (passengers.length >= maxPassengers) {
      return;
    }

    setFormError("");
    setSaveMessage("");
    setPassengers((prev) => [...prev, buildEmptyPassenger(prev.length + 1)]);
    setValidationErrors((prev) => ({
      ...prev,
      passengers: [...(prev.passengers || []), {}],
    }));
  };

  const handleRemovePassenger = (index) => {
    if (passengers.length <= 1) {
      return;
    }

    setFormError("");
    setSaveMessage("");
    setPassengers((prev) => prev.filter((_, passengerIndex) => passengerIndex !== index));
    setValidationErrors((prev) => {
      const nextPassengerErrors = Array.isArray(prev.passengers) ? [...prev.passengers] : [];
      nextPassengerErrors.splice(index, 1);

      return {
        ...prev,
        passengers: nextPassengerErrors,
      };
    });
  };

  const handleChangeSeats = () => {
    if (!flowDraft) {
      navigate(-1);
      return;
    }

    const params = new URLSearchParams();
    params.set("from", flowDraft.fromCode);
    params.set("to", flowDraft.toCode);
    params.set("date", flowDraft.date);
    params.set("class", flowDraft.classCode);

    navigate(`/trains/${flowDraft.trainNumber}/seats?${params.toString()}`);
  };

  const handleProceedToPay = async () => {
    if (!flowDraft) {
      return;
    }

    setFormError("");
    setSaveMessage("");

    if (passengers.length !== maxPassengers) {
      setFormError(`Add details for all ${maxPassengers} selected passengers before continuing.`);
      return;
    }

    const passengerFieldErrors = passengers.map((passenger) => validatePassenger(passenger));
    const contactFieldErrors = validateContact(contact);

    const hasPassengerErrors = passengerFieldErrors.some((errors) => Object.keys(errors).length > 0);
    const hasContactErrors = Object.keys(contactFieldErrors).length > 0;

    setValidationErrors({
      passengers: passengerFieldErrors,
      contact: contactFieldErrors,
    });

    if (hasPassengerErrors || hasContactErrors) {
      setFormError("Please fix the highlighted fields before continuing.");
      return;
    }

    const normalizedPassengers = passengers.map((passenger) => ({
      ...passenger,
      fullName: passenger.fullName.trim().replace(/\s+/g, " "),
      age: Number(passenger.age),
    }));

    const normalizedContact = {
      phone: contact.phone.replace(/\D/g, "").slice(-10),
      email: contact.email.trim().toLowerCase(),
    };

    const payload = {
      ...flowDraft,
      stage: "passenger-details-complete",
      passengers: normalizedPassengers,
      contact: normalizedContact,
    };

    setSubmitting(true);
    const savedDraft = savePassengerFlowDraft(payload);
    setSubmitting(false);

    if (!savedDraft?.flowId) {
      setFormError("Unable to continue to payment. Please try again.");
      return;
    }

    setFlowDraft(savedDraft);

    const params = new URLSearchParams();
    params.set("flowId", savedDraft.flowId);

    navigate(`/trains/${savedDraft.trainNumber}/payment?${params.toString()}`, {
      state: {
        source: "passenger-page",
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-40 min-[1100px]:pb-28">
        <div className="mx-auto w-full max-w-330 rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 h-56 animate-pulse" />
      </div>
    );
  }

  if (accessError || !flowDraft) {
    return (
      <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
        <div className="mx-auto w-full max-w-xl rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-6 text-center">
          <p className="text-white text-xl font-semibold mb-2">Passenger details unavailable</p>
          <p className="text-gray-400 text-sm mb-4">{accessError || "Please continue from seat selection."}</p>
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
    <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-40 min-[1100px]:pb-28">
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
          <h2 className="text-white text-base font-semibold">Passenger Details</h2>
          <span className="w-4"></span>
        </motion.div>

        <motion.section
          className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4 mb-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-white text-base min-[700px]:text-lg font-semibold truncate">
                {flowDraft.trainNumber} - {flowDraft.trainName || "Selected Train"}
              </h1>
              <p className="text-gray-400 text-xs min-[700px]:text-sm mt-1">
                {formatDate(flowDraft.date)} | {flowDraft.fromCode} → {flowDraft.toCode}
              </p>
              <p className="text-gray-500 text-xs mt-1">
                {flowDraft.classCode} | Seats: {formatSeatList(flowDraft.coachCode, flowDraft.selectedSeats)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleChangeSeats}
              className="rounded-lg border border-[#24314d] bg-[#15233e] px-3 py-1.5 text-xs text-gray-200 hover:border-[#34518a] transition-colors"
            >
              Change
            </button>
          </div>

          {!fromTrustedFlow && (
            <p className="text-[11px] text-gray-500 mt-2">Secure context: restored from verified booking flow.</p>
          )}
        </motion.section>

        <motion.section
          className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut", delay: 0.05 }}
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-white text-sm min-[700px]:text-base font-semibold">Passenger Details</p>
              <p className="text-gray-500 text-xs mt-1">Add up to {maxPassengers} passengers</p>
            </div>
          </div>

          <AnimatePresence initial={false}>
            <div className="space-y-3">
                      {passengers.map((passenger, index) => {
                        const passengerFieldErrors = validationErrors.passengers?.[index] || {};

                        return (
                <motion.article
                  key={passenger.id}
                  className="rounded-xl border border-[#212f4c] bg-[#101b31]/90 p-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-white text-sm font-semibold">
                      {index + 1}. {passenger.fullName?.trim() || `Passenger ${index + 1}`}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleRemovePassenger(index)}
                      disabled={passengers.length <= 1}
                      className="text-gray-400 hover:text-[#ff6b88] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label={`Remove passenger ${index + 1}`}
                    >
                      <FontAwesomeIcon icon={faTrashCan} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 min-[700px]:grid-cols-3 gap-2">
                    <label className="text-xs text-gray-400">
                      Full Name
                      <input
                        type="text"
                        value={passenger.fullName}
                        onChange={(event) => handlePassengerFieldChange(index, "fullName", event.target.value)}
                        className={getFieldClass(Boolean(passengerFieldErrors.fullName))}
                        placeholder="Enter full name"
                      />
                      {passengerFieldErrors.fullName && (
                        <span className="mt-1 block text-[11px] text-[#ff8aa2]">{passengerFieldErrors.fullName}</span>
                      )}
                    </label>

                    <label className="text-xs text-gray-400">
                      Age
                      <input
                        type="number"
                        min="1"
                        max="120"
                        value={passenger.age}
                        onChange={(event) => handlePassengerFieldChange(index, "age", event.target.value)}
                        className={getFieldClass(Boolean(passengerFieldErrors.age))}
                        placeholder="Age"
                      />
                      {passengerFieldErrors.age && (
                        <span className="mt-1 block text-[11px] text-[#ff8aa2]">{passengerFieldErrors.age}</span>
                      )}
                    </label>

                    <label className="text-xs text-gray-400">
                      Gender
                      <select
                        value={passenger.gender}
                        onChange={(event) => handlePassengerFieldChange(index, "gender", event.target.value)}
                        className={getFieldClass(Boolean(passengerFieldErrors.gender))}
                      >
                        <option value="">Select</option>
                        {GENDER_OPTIONS.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                      {passengerFieldErrors.gender && (
                        <span className="mt-1 block text-[11px] text-[#ff8aa2]">{passengerFieldErrors.gender}</span>
                      )}
                    </label>
                  </div>

                  <div className="mt-2 grid grid-cols-1 min-[700px]:grid-cols-2 gap-2">
                    <label className="text-xs text-gray-400">
                      Berth Preference
                      <select
                        value={passenger.berthPreference}
                        onChange={(event) => handlePassengerFieldChange(index, "berthPreference", event.target.value)}
                        className={getFieldClass(Boolean(passengerFieldErrors.berthPreference))}
                      >
                        {BERTH_OPTIONS.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                      {passengerFieldErrors.berthPreference && (
                        <span className="mt-1 block text-[11px] text-[#ff8aa2]">{passengerFieldErrors.berthPreference}</span>
                      )}
                    </label>

                    <label className="text-xs text-gray-400">
                      Food Preference
                      <select
                        value={passenger.foodPreference}
                        onChange={(event) => handlePassengerFieldChange(index, "foodPreference", event.target.value)}
                        className={getFieldClass(Boolean(passengerFieldErrors.foodPreference))}
                      >
                        {FOOD_OPTIONS.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                      {passengerFieldErrors.foodPreference && (
                        <span className="mt-1 block text-[11px] text-[#ff8aa2]">{passengerFieldErrors.foodPreference}</span>
                      )}
                    </label>
                  </div>
                </motion.article>
                );
              })}
            </div>
          </AnimatePresence>

          <motion.button
            type="button"
            onClick={handleAddPassenger}
            disabled={passengers.length >= maxPassengers}
            className="mt-3 w-full rounded-lg border border-[#2a3d63] bg-[#121f38] py-2 text-sm text-white font-semibold transition-colors hover:border-[#4c68a0] disabled:opacity-45 disabled:cursor-not-allowed"
            whileTap={{ scale: 0.98 }}
          >
            <FontAwesomeIcon icon={faPlus} className="mr-2" />
            Add Passenger
          </motion.button>

          <div className="mt-4 rounded-xl border border-[#212f4c] bg-[#101b31]/90 p-3">
            <p className="text-white text-sm font-semibold">Contact Details</p>

            <div className="mt-2 grid grid-cols-1 min-[700px]:grid-cols-2 gap-2">
              <label className="text-xs text-gray-400">
                Phone Number
                <input
                  type="tel"
                  value={contact.phone}
                  onChange={(event) => handleContactFieldChange("phone", event.target.value)}
                  className={getFieldClass(Boolean(validationErrors.contact?.phone))}
                  placeholder="Enter phone number"
                />
                {validationErrors.contact?.phone && (
                  <span className="mt-1 block text-[11px] text-[#ff8aa2]">{validationErrors.contact.phone}</span>
                )}
              </label>

              <label className="text-xs text-gray-400">
                Email
                <input
                  type="email"
                  value={contact.email}
                  onChange={(event) => handleContactFieldChange("email", event.target.value)}
                  className={getFieldClass(Boolean(validationErrors.contact?.email))}
                  placeholder="Enter email"
                />
                {validationErrors.contact?.email && (
                  <span className="mt-1 block text-[11px] text-[#ff8aa2]">{validationErrors.contact.email}</span>
                )}
              </label>
            </div>
          </div>

          {formError && <p className="mt-3 text-xs text-[#ff8aa2]">{formError}</p>}
          {saveMessage && <p className="mt-3 text-xs text-[#62e09a]">{saveMessage}</p>}
        </motion.section>
      </div>

      <motion.div
        className="fixed bottom-16 min-[1100px]:bottom-4 left-0 right-0 z-30 px-3 min-[700px]:px-6 min-[1100px]:px-8"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <div className="mx-auto w-full max-w-330 rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/98 p-3 min-[700px]:p-4 shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-gray-400 text-xs">Total Amount</p>
              <p className="text-white text-xl min-[700px]:text-2xl font-bold">₹ {totalAmount.toLocaleString("en-IN")}</p>
            </div>

            <motion.button
              type="button"
              onClick={handleProceedToPay}
              disabled={submitting}
              className="rounded-xl bg-[#5b44ea] px-6 min-[700px]:px-8 py-2.5 text-white text-sm min-[700px]:text-base font-semibold transition-opacity hover:opacity-90 disabled:opacity-55 disabled:cursor-not-allowed"
              whileTap={{ scale: 0.98 }}
            >
              {submitting ? "Saving..." : "Proceed to Pay"}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default PassengerDetailsPage;
