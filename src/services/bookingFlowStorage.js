import { addNotification } from "./notificationStorage";
import { getAuthenticatedUser } from "./authStorage";

const BOOKING_FLOW_STORAGE_KEY = "railway_booking_flow_v1";
const BOOKING_SUBMISSIONS_STORAGE_KEY = "railway_booking_submissions_v1";
const BOOKING_TRANSACTIONS_STORAGE_KEY = "railway_booking_transactions_v1";
const FLOW_MAX_AGE_MS = 30 * 60 * 1000;
const PAYMENT_API_DELAY_MS = 950;
const CANCELLATION_LOCK_WINDOW_MS = 24 * 60 * 60 * 1000;

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function safeParseJSON(value) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function normalize(value) {
  return value?.toString().trim() || "";
}

function normalizeUpper(value) {
  return normalize(value).toUpperCase();
}

function normalizeLower(value) {
  return normalize(value).toLowerCase();
}

function normalizePnr(value) {
  return normalize(value).replace(/\D/g, "");
}

function parseDateValue(dateValue) {
  const raw = normalize(dateValue);
  if (!raw) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split("-").map(Number);
    return new Date(year, month - 1, day, 0, 0, 0, 0);
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function parseJourneyDateTime(dateValue, timeValue) {
  const date = parseDateValue(dateValue);
  if (!date) {
    return 0;
  }

  const [hourText = "0", minuteText = "0"] = (normalize(timeValue) || "00:00").split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);

  date.setHours(Number.isFinite(hour) ? hour : 0, Number.isFinite(minute) ? minute : 0, 0, 0);
  return date.getTime();
}

function generateFlowId() {
  return `flow_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function generateBookingId() {
  const now = Date.now().toString();
  const random = Math.floor(100 + (Math.random() * 900)).toString();
  return `${now.slice(-7)}${random}`;
}

function hasRequiredDraftFields(draft) {
  const requiredStrings = [
    draft?.flowId,
    draft?.trainNumber,
    draft?.fromCode,
    draft?.toCode,
    draft?.date,
    draft?.classCode,
    draft?.coachCode,
  ];

  if (requiredStrings.some((item) => !normalize(item))) {
    return false;
  }

  if (!Array.isArray(draft.selectedSeats) || draft.selectedSeats.length === 0) {
    return false;
  }

  return true;
}

function hasValidPassengerDetails(draft) {
  if (!Array.isArray(draft?.passengers) || draft.passengers.length === 0) {
    return false;
  }

  if (draft.passengers.length !== draft.selectedSeats.length) {
    return false;
  }

  const passengersValid = draft.passengers.every((passenger) => {
    const name = passenger?.fullName?.toString().trim() || "";
    const ageNumber = Number(passenger?.age);
    const gender = passenger?.gender?.toString().trim() || "";
    const berthPreference = passenger?.berthPreference?.toString().trim() || "";
    const foodPreference = passenger?.foodPreference?.toString().trim() || "";

    return Boolean(
      name
      && Number.isFinite(ageNumber)
      && ageNumber >= 1
      && ageNumber <= 120
      && gender
      && berthPreference
      && foodPreference,
    );
  });

  if (!passengersValid) {
    return false;
  }

  const phoneDigits = (draft?.contact?.phone || "").toString().replace(/\D/g, "");
  if (phoneDigits.length !== 10) {
    return false;
  }

  const email = (draft?.contact?.email || "").toString().trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getSubmissionHistory() {
  if (!canUseStorage()) {
    return [];
  }

  const parsed = safeParseJSON(window.localStorage.getItem(BOOKING_SUBMISSIONS_STORAGE_KEY));
  return Array.isArray(parsed) ? parsed : [];
}

function getTransactionHistory() {
  if (!canUseStorage()) {
    return [];
  }

  const parsed = safeParseJSON(window.localStorage.getItem(BOOKING_TRANSACTIONS_STORAGE_KEY));
  return Array.isArray(parsed) ? parsed : [];
}

function getCurrentAuthIdentity() {
  const user = getAuthenticatedUser();

  return {
    userId: normalize(user?.id),
    userEmail: normalizeLower(user?.email),
  };
}

function getTransactionOwnerIdentity(transaction) {
  return {
    userId: normalize(transaction?.userId),
    userEmail: normalizeLower(transaction?.userEmail || transaction?.contact?.email),
  };
}

function isTransactionOwnedByUser(transaction, identity = getCurrentAuthIdentity()) {
  if (!transaction || typeof transaction !== "object") {
    return false;
  }

  const owner = getTransactionOwnerIdentity(transaction);
  const targetUserId = normalize(identity?.userId);
  const targetUserEmail = normalizeLower(identity?.userEmail);

  if (!targetUserId && !targetUserEmail) {
    return false;
  }

  if (owner.userId && targetUserId) {
    return owner.userId === targetUserId;
  }

  if (owner.userEmail && targetUserEmail) {
    return owner.userEmail === targetUserEmail;
  }

  return false;
}

export function buildEmptyPassenger(index = 1) {
  return {
    id: `passenger_${index}_${Math.random().toString(36).slice(2, 8)}`,
    fullName: "",
    age: "",
    gender: "",
    berthPreference: "No Preference",
    foodPreference: "No Preference",
  };
}

export function createPassengerFlowDraft(payload) {
  if (!canUseStorage()) {
    return null;
  }

  const selectedSeats = Array.isArray(payload?.selectedSeats)
    ? payload.selectedSeats
      .map((seat) => Number(seat))
      .filter((seat) => Number.isFinite(seat))
    : [];

  const requiredValues = [
    payload?.trainNumber,
    payload?.fromCode,
    payload?.toCode,
    payload?.date,
    payload?.classCode,
    payload?.coachCode,
  ];

  if (requiredValues.some((item) => !normalize(item)) || selectedSeats.length === 0) {
    return null;
  }

  const now = Date.now();
  const seatCount = selectedSeats.length;

  const draft = {
    flowId: generateFlowId(),
    createdAt: now,
    updatedAt: now,
    stage: "seats-confirmed",
    trainNumber: normalize(payload.trainNumber),
    trainName: normalize(payload.trainName),
    fromCity: normalize(payload.fromCity),
    toCity: normalize(payload.toCity),
    departure: normalize(payload.departure),
    arrival: normalize(payload.arrival),
    durationMinutes: Number(payload.durationMinutes) || 0,
    fromCode: normalizeUpper(payload.fromCode),
    toCode: normalizeUpper(payload.toCode),
    date: normalize(payload.date),
    classCode: normalizeUpper(payload.classCode),
    coachCode: normalizeUpper(payload.coachCode),
    selectedSeats,
    farePerSeat: Number(payload.farePerSeat) || 0,
    totalFare: Number(payload.totalFare) || 0,
    passengers: Array.from({ length: seatCount }, (_, index) => buildEmptyPassenger(index + 1)),
    contact: {
      phone: "",
      email: "",
    },
  };

  window.localStorage.setItem(BOOKING_FLOW_STORAGE_KEY, JSON.stringify(draft));
  return draft;
}

export function getPassengerFlowDraft() {
  if (!canUseStorage()) {
    return null;
  }

  const parsed = safeParseJSON(window.localStorage.getItem(BOOKING_FLOW_STORAGE_KEY));
  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  return parsed;
}

export function savePassengerFlowDraft(draft) {
  if (!canUseStorage() || !draft || typeof draft !== "object") {
    return null;
  }

  const nextDraft = {
    ...draft,
    updatedAt: Date.now(),
  };

  window.localStorage.setItem(BOOKING_FLOW_STORAGE_KEY, JSON.stringify(nextDraft));
  return nextDraft;
}

export function validatePassengerFlowAccess({ trainNumber, flowId }) {
  if (!normalize(trainNumber) || !normalize(flowId)) {
    return {
      ok: false,
      error: "Missing passenger flow context. Please continue from seat selection.",
    };
  }

  const draft = getPassengerFlowDraft();

  if (!draft) {
    return {
      ok: false,
      error: "Booking context not found. Please select seats again.",
    };
  }

  if (draft.flowId !== flowId) {
    return {
      ok: false,
      error: "This passenger session is no longer valid.",
    };
  }

  if (normalize(draft.trainNumber) !== normalize(trainNumber)) {
    return {
      ok: false,
      error: "Passenger session does not match this train.",
    };
  }

  const referenceTime = Number(draft.updatedAt || draft.createdAt || 0);
  if (!referenceTime || (Date.now() - referenceTime) > FLOW_MAX_AGE_MS) {
    return {
      ok: false,
      error: "Passenger session expired. Please start again from seat selection.",
    };
  }

  if (!hasRequiredDraftFields(draft)) {
    return {
      ok: false,
      error: "Booking details are incomplete. Please pick seats again.",
    };
  }

  return {
    ok: true,
    draft,
  };
}

export function validatePaymentFlowAccess({ trainNumber, flowId }) {
  const currentUser = getAuthenticatedUser();
  if (!currentUser?.id) {
    return {
      ok: false,
      error: "Please login before proceeding to payment.",
    };
  }

  const validation = validatePassengerFlowAccess({ trainNumber, flowId });

  if (!validation.ok) {
    return validation;
  }

  if (validation.draft?.stage === "payment-complete" && normalize(validation.draft?.bookingId)) {
    return {
      ok: false,
      error: "Payment has already been completed for this booking.",
      redirectBookingId: validation.draft.bookingId,
    };
  }

  if (!hasValidPassengerDetails(validation.draft)) {
    return {
      ok: false,
      error: "Passenger details are incomplete. Please review details before payment.",
    };
  }

  return validation;
}

export async function simulatePassengerDetailsPost(payload) {
  if (!canUseStorage()) {
    return { ok: false };
  }

  const now = Date.now();
  const history = getSubmissionHistory();
  const nextRecord = {
    ...payload,
    postedAt: now,
  };

  window.localStorage.setItem(
    BOOKING_SUBMISSIONS_STORAGE_KEY,
    JSON.stringify([nextRecord, ...history].slice(0, 20)),
  );

  await new Promise((resolve) => {
    setTimeout(resolve, 260);
  });

  return {
    ok: true,
    postedAt: now,
  };
}

export async function simulatePaymentTransaction({ trainNumber, flowId, paymentMethod, paymentDetails = {} }) {
  if (!canUseStorage()) {
    return { ok: false, error: "Storage is unavailable." };
  }

  const validation = validatePaymentFlowAccess({ trainNumber, flowId });
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const currentUser = getAuthenticatedUser();
  if (!currentUser?.id) {
    return { ok: false, error: "Please login to complete payment." };
  }

  const draft = validation.draft;
  const now = Date.now();
  const bookingId = generateBookingId();
  const transactionId = `TXN${String(now).slice(-8)}${Math.floor(100 + (Math.random() * 900))}`;

  const record = {
    bookingId,
    transactionId,
    status: "confirmed",
    userId: normalize(currentUser.id),
    userEmail: normalizeLower(currentUser.email),
    userName: normalize(currentUser.fullName),
    bookedAt: now,
    paymentMethod: normalizeUpper(paymentMethod) || "CARD",
    paymentDetails,
    amount: Number(draft.totalFare) || 0,
    trainNumber: draft.trainNumber,
    trainName: draft.trainName,
    fromCode: draft.fromCode,
    toCode: draft.toCode,
    fromCity: draft.fromCity || "",
    toCity: draft.toCity || "",
    departure: draft.departure || "",
    arrival: draft.arrival || "",
    durationMinutes: Number(draft.durationMinutes) || 0,
    date: draft.date,
    classCode: draft.classCode,
    coachCode: draft.coachCode,
    seats: Array.isArray(draft.selectedSeats) ? draft.selectedSeats : [],
    passengers: Array.isArray(draft.passengers) ? draft.passengers : [],
    contact: draft.contact || { phone: "", email: "" },
  };

  const history = getTransactionHistory();
  window.localStorage.setItem(
    BOOKING_TRANSACTIONS_STORAGE_KEY,
    JSON.stringify([record, ...history].slice(0, 50)),
  );

  savePassengerFlowDraft({
    ...draft,
    stage: "payment-complete",
    bookingId,
    transactionId,
  });

  addNotification({
    title: "Booking confirmed",
    message: `${record.trainNumber} ${record.fromCode} to ${record.toCode} on ${record.date}. PNR ${record.bookingId}.`,
    kind: "success",
    actionPath: `/booking/confirmed/${record.bookingId}`,
    bookingId: record.bookingId,
  });

  await new Promise((resolve) => {
    setTimeout(resolve, PAYMENT_API_DELAY_MS);
  });

  return {
    ok: true,
    record,
  };
}

export function getTransactionByBookingId(bookingId) {
  const target = normalize(bookingId);
  if (!target) {
    return null;
  }

  const identity = getCurrentAuthIdentity();
  const transactions = getTransactionHistory();
  return transactions.find((item) => (
    normalize(item.bookingId) === target
    && isTransactionOwnedByUser(item, identity)
  )) || null;
}

export function getTransactionByPnr(pnr) {
  const targetPnr = normalizePnr(pnr);
  if (!targetPnr) {
    return null;
  }

  const identity = getCurrentAuthIdentity();
  const transactions = getTransactionHistory();

  return transactions.find((item) => {
    if (!isTransactionOwnedByUser(item, identity)) {
      return false;
    }

    const bookingPnr = normalizePnr(item.bookingId);
    const transactionPnr = normalizePnr(item.transactionId);
    return bookingPnr === targetPnr || transactionPnr === targetPnr;
  }) || null;
}

export function getAllTransactions() {
  const identity = getCurrentAuthIdentity();
  if (!identity.userId && !identity.userEmail) {
    return [];
  }

  const transactions = getTransactionHistory();

  return transactions
    .filter((item) => isTransactionOwnedByUser(item, identity))
    .sort((a, b) => Number(b.bookedAt || 0) - Number(a.bookedAt || 0));
}

export function getBookingJourneyTimestamp(booking) {
  return parseJourneyDateTime(booking?.date, booking?.departure);
}

export function getBookingDisplayBucket(booking, nowTimestamp = Date.now()) {
  const status = normalize(booking?.status).toLowerCase() || "confirmed";

  if (status === "cancelled") {
    return "cancelled";
  }

  const journeyTimestamp = getBookingJourneyTimestamp(booking);
  if (!journeyTimestamp) {
    return "upcoming";
  }

  return journeyTimestamp >= nowTimestamp ? "upcoming" : "completed";
}

export function canCancelBooking(booking, nowTimestamp = Date.now()) {
  if (getBookingDisplayBucket(booking, nowTimestamp) !== "upcoming") {
    return false;
  }

  const journeyTimestamp = getBookingJourneyTimestamp(booking);
  if (!journeyTimestamp) {
    return false;
  }

  return (journeyTimestamp - nowTimestamp) >= CANCELLATION_LOCK_WINDOW_MS;
}

export function updateTransactionStatus(bookingId, status) {
  if (!canUseStorage()) {
    return null;
  }

  const targetBookingId = normalize(bookingId);
  const nextStatus = normalize(status).toLowerCase();

  if (!targetBookingId || !["confirmed", "cancelled"].includes(nextStatus)) {
    return null;
  }

  const identity = getCurrentAuthIdentity();
  if (!identity.userId && !identity.userEmail) {
    return null;
  }

  const now = Date.now();
  let updatedTransaction = null;
  let cancellationBlocked = false;

  const nextTransactions = getTransactionHistory().map((transaction) => {
    if (normalize(transaction.bookingId) !== targetBookingId) {
      return transaction;
    }

    if (!isTransactionOwnedByUser(transaction, identity)) {
      return transaction;
    }

    if (nextStatus === "cancelled" && !canCancelBooking(transaction, now)) {
      cancellationBlocked = true;
      return transaction;
    }

    updatedTransaction = {
      ...transaction,
      status: nextStatus,
      statusUpdatedAt: now,
      cancelledAt: nextStatus === "cancelled" ? now : null,
    };

    return updatedTransaction;
  });

  if (cancellationBlocked) {
    return null;
  }

  if (!updatedTransaction) {
    return null;
  }

  window.localStorage.setItem(
    BOOKING_TRANSACTIONS_STORAGE_KEY,
    JSON.stringify(nextTransactions.slice(0, 50)),
  );

  if (nextStatus === "cancelled") {
    addNotification({
      title: "Booking cancelled",
      message: `${updatedTransaction.trainNumber} ${updatedTransaction.fromCode} to ${updatedTransaction.toCode} on ${updatedTransaction.date} was cancelled.`,
      kind: "warning",
      actionPath: "/bookings",
      bookingId: updatedTransaction.bookingId,
    });
  }

  return updatedTransaction;
}
