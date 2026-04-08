import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faBuildingColumns,
  faCircleCheck,
  faClock,
  faCreditCard,
  faLock,
  faMobileScreenButton,
  faShieldHalved,
  faWallet,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  savePassengerFlowDraft,
  simulatePaymentTransaction,
  validatePaymentFlowAccess,
} from "../../services/bookingFlowStorage";

const PAYMENT_METHODS = [
  {
    key: "UPI",
    label: "UPI",
    subtitle: "Pay using any UPI app",
    icon: faMobileScreenButton,
    badge: "UPI",
    badgeClass: "bg-[#1f2b43] text-gray-200",
  },
  {
    key: "CARD",
    label: "Debit / Credit Card",
    subtitle: "Visa, Mastercard, Rupay",
    icon: faCreditCard,
    badge: "CARD",
    badgeClass: "bg-gradient-to-r from-[#ff4d72] to-[#ffcb47] text-black",
  },
  {
    key: "NETBANKING",
    label: "Net Banking",
    subtitle: "All major banks supported",
    icon: faBuildingColumns,
    badge: "NB",
    badgeClass: "bg-[#24375d] text-[#9db5ff]",
  },
  {
    key: "WALLET",
    label: "Wallets",
    subtitle: "Pay using wallet balance",
    icon: faWallet,
    badge: "W",
    badgeClass: "bg-[#2b2a66] text-[#b1abff]",
  },
];

const NET_BANKING_OPTIONS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Punjab National Bank",
];

const WALLET_OPTIONS = [
  "Paytm",
  "PhonePe Wallet",
  "Amazon Pay",
  "Mobikwik",
];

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

function formatSeatList(coachCode, seats) {
  if (!Array.isArray(seats) || seats.length === 0) {
    return "No seats selected";
  }

  return seats.map((seat) => `${coachCode}-${seat}`).join(", ");
}

function getFieldClass(hasError) {
  return `mt-1 w-full rounded-lg border bg-[#121f38] px-3 py-2 text-sm text-white outline-none transition-colors placeholder:text-gray-500 ${hasError ? "border-[#ff6b88] focus:border-[#ff6b88]" : "border-[#24314d] focus:border-[#5b44ea]"}`;
}

function formatCardNumberInput(value) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function formatExpiryInput(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function formatCvvInput(value) {
  return value.replace(/\D/g, "").slice(0, 3);
}

function isValidLuhn(cardNumberDigits) {
  let sum = 0;
  let shouldDouble = false;

  for (let i = cardNumberDigits.length - 1; i >= 0; i -= 1) {
    let digit = Number(cardNumberDigits[i]);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

function isFutureOrCurrentExpiry(expiryText) {
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryText)) {
    return false;
  }

  const [monthText, yearText] = expiryText.split("/");
  const month = Number(monthText);
  const year = Number(`20${yearText}`);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  if (year < currentYear) {
    return false;
  }

  if (year === currentYear && month < currentMonth) {
    return false;
  }

  return true;
}

function PaymentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { trainNumber } = useParams();
  const [searchParams] = useSearchParams();

  const flowId = searchParams.get("flowId") || "";

  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [flowDraft, setFlowDraft] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("CARD");
  const [upiId, setUpiId] = useState("");
  const [selectedBank, setSelectedBank] = useState("");
  const [selectedWallet, setSelectedWallet] = useState("");
  const [cardDetails, setCardDetails] = useState({
    cardNumber: "1234 5678 9012 3456",
    expiry: "12/29",
    cvv: "123",
    cardholderName: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [paymentError, setPaymentError] = useState("");
  const [processing, setProcessing] = useState(false);

  const fromTrustedFlow = location.state?.source === "passenger-page";

  useEffect(() => {
    const validation = validatePaymentFlowAccess({ trainNumber, flowId });

    if (!validation.ok) {
      if (validation.redirectBookingId) {
        navigate(`/booking/confirmed/${validation.redirectBookingId}`, { replace: true });
        return;
      }

      setAccessError(validation.error);
      setLoading(false);
      return;
    }

    const draft = validation.draft;
    const primaryPassenger = draft.passengers?.[0]?.fullName || "Passenger";

    setFlowDraft(draft);
    setCardDetails((prev) => ({
      ...prev,
      cardholderName: primaryPassenger.toUpperCase(),
    }));
    setUpiId(`${primaryPassenger.toLowerCase().replace(/\s+/g, ".")}@upi`);
    setAccessError("");
    setLoading(false);
  }, [trainNumber, flowId, navigate]);

  const totalAmount = useMemo(() => Number(flowDraft?.totalFare) || 0, [flowDraft]);

  const handleMethodChange = (methodKey) => {
    setPaymentMethod(methodKey);
    setFieldErrors({});
    setPaymentError("");
  };

  const handleCardFieldChange = (field, value) => {
    const sanitizedValue = field === "cardNumber"
      ? formatCardNumberInput(value)
      : field === "expiry"
        ? formatExpiryInput(value)
        : field === "cvv"
          ? formatCvvInput(value)
          : value;

    setCardDetails((prev) => ({
      ...prev,
      [field]: sanitizedValue,
    }));

    setFieldErrors((prev) => {
      const next = { ...prev };
      if (next[field]) {
        delete next[field];
      }
      return next;
    });

    setPaymentError("");
  };

  const handleUpiChange = (value) => {
    setUpiId(value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.upiId;
      return next;
    });
    setPaymentError("");
  };

  const handleBankChange = (value) => {
    setSelectedBank(value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.selectedBank;
      return next;
    });
    setPaymentError("");
  };

  const handleWalletChange = (value) => {
    setSelectedWallet(value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.selectedWallet;
      return next;
    });
    setPaymentError("");
  };

  const validatePaymentInput = () => {
    const errors = {};

    if (paymentMethod === "CARD") {
      const cardDigits = cardDetails.cardNumber.replace(/\D/g, "");
      if (cardDigits.length !== 16) {
        errors.cardNumber = "Enter a valid 16-digit card number.";
      } else if (!isValidLuhn(cardDigits)) {
        errors.cardNumber = "Card number failed validation check.";
      }

      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardDetails.expiry.trim())) {
        errors.expiry = "Use MM/YY format.";
      } else if (!isFutureOrCurrentExpiry(cardDetails.expiry.trim())) {
        errors.expiry = "Card expiry cannot be in the past.";
      }

      if (!/^\d{3}$/.test(cardDetails.cvv.trim())) {
        errors.cvv = "CVV must be 3 digits.";
      }

      const cardholderName = cardDetails.cardholderName.trim();
      if (!cardholderName || cardholderName.length < 2) {
        errors.cardholderName = "Enter cardholder name.";
      } else if (!/^[a-zA-Z][a-zA-Z .'-]*$/.test(cardholderName)) {
        errors.cardholderName = "Enter a valid cardholder name.";
      }
    }

    if (paymentMethod === "UPI") {
      if (!/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(upiId.trim())) {
        errors.upiId = "Enter a valid UPI ID.";
      }
    }

    if (paymentMethod === "NETBANKING" && !selectedBank) {
      errors.selectedBank = "Select your bank.";
    }

    if (paymentMethod === "WALLET" && !selectedWallet) {
      errors.selectedWallet = "Select your wallet provider.";
    }

    return errors;
  };

  const handlePay = async () => {
    if (!flowDraft) {
      return;
    }

    setPaymentError("");
    const nextErrors = validatePaymentInput();
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setPaymentError("Please fix the highlighted payment fields.");
      return;
    }

    const updatedDraft = savePassengerFlowDraft({
      ...flowDraft,
      stage: "payment-initiated",
      paymentMethod,
    });

    const flowForPayment = updatedDraft || flowDraft;
    setFlowDraft(flowForPayment);

    const paymentDetails = paymentMethod === "CARD"
      ? {
        cardLast4: cardDetails.cardNumber.replace(/\D/g, "").slice(-4),
        cardholderName: cardDetails.cardholderName.trim().replace(/\s+/g, " "),
        expiry: cardDetails.expiry.trim(),
      }
      : paymentMethod === "UPI"
        ? { upiId: upiId.trim().toLowerCase() }
        : paymentMethod === "NETBANKING"
          ? { bankName: selectedBank }
          : paymentMethod === "WALLET"
            ? { walletName: selectedWallet }
            : {};

    setProcessing(true);
    const paymentResult = await simulatePaymentTransaction({
      trainNumber: flowForPayment.trainNumber,
      flowId: flowForPayment.flowId,
      paymentMethod,
      paymentDetails,
    });
    setProcessing(false);

    if (!paymentResult.ok || !paymentResult.record?.bookingId) {
      setPaymentError(paymentResult.error || "Payment failed. Please try again.");
      return;
    }

    navigate(`/booking/confirmed/${paymentResult.record.bookingId}`, {
      replace: true,
      state: {
        source: "payment-page",
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
        <div className="mx-auto w-full max-w-330 rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 h-56 animate-pulse" />
      </div>
    );
  }

  if (accessError || !flowDraft) {
    return (
      <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
        <div className="mx-auto w-full max-w-xl rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-6 text-center">
          <p className="text-white text-xl font-semibold mb-2">Payment unavailable</p>
          <p className="text-gray-400 text-sm mb-4">{accessError || "Please proceed from passenger details."}</p>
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
          <h2 className="text-white text-base font-semibold">Payment</h2>
          <span className="w-4"></span>
        </motion.div>

        <div className="grid grid-cols-1 min-[1100px]:grid-cols-[minmax(0,1fr)_370px] gap-3 min-[1100px]:gap-4">
          <motion.section
            className="space-y-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-white text-sm min-[700px]:text-base font-semibold">Payment Methods</p>
                <p className="text-gray-300 text-xs">Total: ₹ {totalAmount.toLocaleString("en-IN")}</p>
              </div>

              <div className="space-y-2">
                {PAYMENT_METHODS.map((method) => {
                  const active = method.key === paymentMethod;

                  return (
                    <motion.button
                      key={method.key}
                      type="button"
                      onClick={() => handleMethodChange(method.key)}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${active ? "border-[#5b44ea] bg-[#151f3b]" : "border-[#24314d] bg-[#121d34] hover:border-[#355089]"}`}
                      whileTap={{ scale: 0.985 }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-lg bg-[#1a2a45] text-[#b1c8ff] flex items-center justify-center">
                            <FontAwesomeIcon icon={method.icon} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-white text-sm font-semibold truncate">{method.label}</p>
                            <p className="text-gray-500 text-xs truncate">{method.subtitle}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide ${method.badgeClass}`}>
                            {method.badge}
                          </span>
                          {active && <FontAwesomeIcon icon={faCircleCheck} className="text-[#62e09a] text-sm" />}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-3 min-[700px]:p-4">
              <p className="text-white text-sm min-[700px]:text-base font-semibold mb-2">
                {paymentMethod === "CARD" ? "Card Details" : paymentMethod === "UPI" ? "UPI Details" : "Payment Details"}
              </p>

              {paymentMethod === "CARD" && (
                <div className="space-y-2">
                  <label className="text-xs text-gray-400 block">
                    Card Number
                    <input
                      type="text"
                      value={cardDetails.cardNumber}
                      onChange={(event) => handleCardFieldChange("cardNumber", event.target.value)}
                      className={getFieldClass(Boolean(fieldErrors.cardNumber))}
                      placeholder="1234 5678 9012 3456"
                    />
                    {fieldErrors.cardNumber && <span className="mt-1 block text-[11px] text-[#ff8aa2]">{fieldErrors.cardNumber}</span>}
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs text-gray-400 block">
                      Expiry Date
                      <input
                        type="text"
                        value={cardDetails.expiry}
                        onChange={(event) => handleCardFieldChange("expiry", event.target.value)}
                        className={getFieldClass(Boolean(fieldErrors.expiry))}
                        placeholder="MM/YY"
                      />
                      {fieldErrors.expiry && <span className="mt-1 block text-[11px] text-[#ff8aa2]">{fieldErrors.expiry}</span>}
                    </label>

                    <label className="text-xs text-gray-400 block">
                      CVV
                      <input
                        type="password"
                        value={cardDetails.cvv}
                        onChange={(event) => handleCardFieldChange("cvv", event.target.value)}
                        className={getFieldClass(Boolean(fieldErrors.cvv))}
                        placeholder="123"
                      />
                      {fieldErrors.cvv && <span className="mt-1 block text-[11px] text-[#ff8aa2]">{fieldErrors.cvv}</span>}
                    </label>
                  </div>

                  <label className="text-xs text-gray-400 block">
                    Cardholder Name
                    <input
                      type="text"
                      value={cardDetails.cardholderName}
                      onChange={(event) => handleCardFieldChange("cardholderName", event.target.value)}
                      className={getFieldClass(Boolean(fieldErrors.cardholderName))}
                      placeholder="RAHUL SHARMA"
                    />
                    {fieldErrors.cardholderName && <span className="mt-1 block text-[11px] text-[#ff8aa2]">{fieldErrors.cardholderName}</span>}
                  </label>
                </div>
              )}

              {paymentMethod === "UPI" && (
                <label className="text-xs text-gray-400 block">
                  UPI ID
                  <input
                    type="text"
                    value={upiId}
                    onChange={(event) => handleUpiChange(event.target.value)}
                    className={getFieldClass(Boolean(fieldErrors.upiId))}
                    placeholder="name@upi"
                  />
                  {fieldErrors.upiId && <span className="mt-1 block text-[11px] text-[#ff8aa2]">{fieldErrors.upiId}</span>}
                </label>
              )}

              {paymentMethod === "NETBANKING" && (
                <label className="text-xs text-gray-400 block">
                  Select Bank
                  <select
                    value={selectedBank}
                    onChange={(event) => handleBankChange(event.target.value)}
                    className={getFieldClass(Boolean(fieldErrors.selectedBank))}
                  >
                    <option value="">Choose bank</option>
                    {NET_BANKING_OPTIONS.map((bankName) => (
                      <option key={bankName} value={bankName}>{bankName}</option>
                    ))}
                  </select>
                  {fieldErrors.selectedBank && <span className="mt-1 block text-[11px] text-[#ff8aa2]">{fieldErrors.selectedBank}</span>}
                </label>
              )}

              {paymentMethod === "WALLET" && (
                <label className="text-xs text-gray-400 block">
                  Select Wallet
                  <select
                    value={selectedWallet}
                    onChange={(event) => handleWalletChange(event.target.value)}
                    className={getFieldClass(Boolean(fieldErrors.selectedWallet))}
                  >
                    <option value="">Choose wallet</option>
                    {WALLET_OPTIONS.map((walletName) => (
                      <option key={walletName} value={walletName}>{walletName}</option>
                    ))}
                  </select>
                  {fieldErrors.selectedWallet && <span className="mt-1 block text-[11px] text-[#ff8aa2]">{fieldErrors.selectedWallet}</span>}
                </label>
              )}

              <motion.button
                type="button"
                onClick={handlePay}
                disabled={processing}
                className="mt-3 w-full rounded-xl bg-[#5b44ea] py-2.5 text-white font-semibold transition-opacity hover:opacity-90 disabled:opacity-55 disabled:cursor-not-allowed"
                whileTap={{ scale: 0.985 }}
              >
                {processing ? `Processing Payment...` : `Pay ₹ ${totalAmount.toLocaleString("en-IN")}`}
              </motion.button>

              <div className="mt-2 flex items-center justify-center gap-2 text-[11px] text-[#62e09a]">
                <FontAwesomeIcon icon={faLock} />
                <span>Your payment is secured</span>
              </div>

              {paymentError && <p className="mt-2 text-xs text-[#ff8aa2]">{paymentError}</p>}
            </div>

            {!fromTrustedFlow && (
              <p className="px-1 text-[11px] text-gray-500">Secure context: loaded from verified passenger flow data.</p>
            )}
          </motion.section>

          <motion.aside
            className="hidden min-[1100px]:block space-y-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut", delay: 0.06 }}
          >
            <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4">
              <p className="text-white text-lg font-semibold mb-3">Booking Summary</p>

              <p className="text-white text-base font-semibold">{flowDraft.trainNumber} - {flowDraft.trainName}</p>
              <p className="text-gray-500 text-xs mt-1">{formatDate(flowDraft.date)}</p>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-white text-2xl font-bold leading-none">{flowDraft.departure || "--:--"}</p>
                  <p className="text-gray-400 text-xs mt-1">{flowDraft.fromCode}</p>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-300">
                  <div className="h-px w-8 bg-[#2e3e5d]"></div>
                  <FontAwesomeIcon icon={faClock} className="text-[10px]" />
                  <span>{formatDuration(flowDraft.durationMinutes)}</span>
                  <div className="h-px w-8 bg-[#2e3e5d]"></div>
                </div>

                <div className="text-right">
                  <p className="text-white text-2xl font-bold leading-none">{flowDraft.arrival || "--:--"}</p>
                  <p className="text-gray-400 text-xs mt-1">{flowDraft.toCode}</p>
                </div>
              </div>

              <p className="mt-4 text-sm text-[#8fa7ff]">
                {flowDraft.classCode} - {formatSeatList(flowDraft.coachCode, flowDraft.selectedSeats)}
              </p>
              <p className="text-xs text-gray-400">{flowDraft.selectedSeats.length} Seats</p>

              <div className="mt-4 border-t border-[#1e2c45] pt-4">
                <p className="text-white text-sm font-semibold mb-2">Passengers</p>
                <div className="space-y-1 text-sm text-gray-300">
                  {(flowDraft.passengers || []).map((passenger, index) => (
                    <p key={passenger.id || index}>{index + 1}. {passenger.fullName || `Passenger ${index + 1}`}</p>
                  ))}
                </div>
              </div>

              <div className="mt-4 border-t border-[#1e2c45] pt-3 flex items-center justify-between">
                <p className="text-gray-400 text-sm">Total Amount</p>
                <p className="text-white text-2xl font-bold">₹ {totalAmount.toLocaleString("en-IN")}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#123d2f] text-[#57e296] flex items-center justify-center">
                  <FontAwesomeIcon icon={faShieldHalved} />
                </div>

                <div>
                  <p className="text-white text-sm font-semibold">100% Secure Payments</p>
                  <p className="text-gray-500 text-xs">Your payment information is safe with us</p>
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </div>
  );
}

export default PaymentPage;
