import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronDown,
  faHeadset,
  faMessage,
  faRoute,
  faTicket,
  faWallet,
  faShieldHalved,
  faFileLines,
  faCalendarCheck,
} from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";

const HELP_CARDS = [
  {
    icon: faRoute,
    title: "Find the right train",
    description: "Use smart route filtering, class selection, and timings to choose faster journeys.",
    action: "Explore trains",
    to: "/trains",
  },
  {
    icon: faTicket,
    title: "Track booking status",
    description: "Use your PNR or transaction number to instantly verify your latest booking state.",
    action: "Check PNR status",
    to: "/pnr-status",
  },
  {
    icon: faWallet,
    title: "Manage cancellations",
    description: "Cancel eligible tickets from My Bookings and rebook in one tap with prefilled search.",
    action: "Open My Bookings",
    to: "/bookings",
  },
];

const FAQ_ITEMS = [
  {
    question: "Why can I not cancel a booking close to departure?",
    answer: "Cancellations are locked in the final 24 hours before journey departure, matching the app policy used in your booking timeline.",
  },
  {
    question: "Can I search trains for old dates?",
    answer: "No. Journey dates are validated to prevent past-date bookings so you always search valid travel options.",
  },
  {
    question: "Where do confirmed booking alerts appear?",
    answer: "You can find all important alerts under the notification bell in the navigation bar. Use Mark all read to clear unread dots.",
  },
  {
    question: "Do I need to complete booking in one go?",
    answer: "Your booking flow is temporarily saved while you continue through seats, passenger details, and payment in sequence.",
  },
];

function HelpPage() {
  const [activeFaq, setActiveFaq] = useState(0);

  const stagger = useMemo(() => ({
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.1,
      },
    },
  }), []);

  const riseIn = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.45, ease: "easeOut" },
    },
  };

  const faqBodyVariants = {
    collapsed: {
      height: 0,
      opacity: 0,
      transition: { duration: 0.2, ease: "easeInOut" },
    },
    expanded: {
      height: "auto",
      opacity: 1,
      transition: { duration: 0.24, ease: "easeInOut" },
    },
  };

  return (
    <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10">
      <motion.div
        className="mx-auto w-full max-w-330"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        <motion.section
          className="relative overflow-hidden rounded-3xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-5 min-[700px]:p-7"
          variants={riseIn}
        >
          <motion.div
            className="pointer-events-none absolute -top-20 -right-10 h-44 w-44 rounded-full bg-[#2a46ff]/15 blur-3xl"
            animate={{ x: [0, -12, 0], y: [0, 8, 0], scale: [1, 1.06, 1] }}
            transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="pointer-events-none absolute -bottom-14 -left-10 h-36 w-36 rounded-full bg-[#1f8f67]/20 blur-3xl"
            animate={{ x: [0, 10, 0], y: [0, -8, 0], scale: [1, 1.04, 1] }}
            transition={{ duration: 5.6, repeat: Infinity, ease: "easeInOut" }}
          />

          <div className="relative z-10 grid min-[1100px]:grid-cols-[1.15fr_0.85fr] gap-6 min-[1100px]:gap-8 items-start">
            <div>
              <p className="inline-flex items-center rounded-full border border-[#2f4369] bg-[#14223a] px-3 py-1 text-xs font-semibold text-[#9eb4ff]">
                <FontAwesomeIcon icon={faHeadset} className="mr-2" />
                Customer Support Hub
              </p>

              <h1 className="text-white text-2xl min-[700px]:text-4xl font-bold leading-tight mt-4">
                Help that moves as
                <span className="block bg-linear-to-r from-[#7da7ff] via-[#8fd5ff] to-[#73efbb] bg-clip-text text-transparent">
                  fast as your journey
                </span>
              </h1>

              <p className="text-gray-300 text-sm min-[700px]:text-base mt-3 max-w-2xl">
                Find booking guidance, cancellation rules, and quick links for support actions without leaving your travel flow.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  to="/pnr-status"
                  className="rounded-lg bg-[#5b44ea] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  Check PNR
                </Link>
                <Link
                  to="/bookings"
                  className="rounded-lg border border-[#2f4369] bg-[#131f34] px-4 py-2.5 text-sm font-semibold text-[#bdd1ff] hover:text-white hover:border-[#426096] transition-colors"
                >
                  Open My Bookings
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 min-[700px]:grid-cols-3 min-[1100px]:grid-cols-1 gap-2.5">
              <motion.div
                className="rounded-xl border border-[#244066] bg-[#11203a] p-3"
                whileHover={{ y: -3, scale: 1.01 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
              >
                <p className="text-[11px] uppercase tracking-wider text-gray-400">Typical Response</p>
                <p className="text-white text-xl font-bold mt-1">under 5 min</p>
                <p className="text-xs text-gray-400 mt-1">for booking and cancellation help</p>
              </motion.div>

              <motion.div
                className="rounded-xl border border-[#244066] bg-[#11203a] p-3"
                whileHover={{ y: -3, scale: 1.01 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
              >
                <p className="text-[11px] uppercase tracking-wider text-gray-400">Support Window</p>
                <p className="text-white text-xl font-bold mt-1">24 x 7</p>
                <p className="text-xs text-gray-400 mt-1">chat-first assistance for urgent updates</p>
              </motion.div>

              <motion.div
                className="rounded-xl border border-[#244066] bg-[#11203a] p-3"
                whileHover={{ y: -3, scale: 1.01 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
              >
                <p className="text-[11px] uppercase tracking-wider text-gray-400">Coverage</p>
                <p className="text-white text-xl font-bold mt-1">PAN India</p>
                <p className="text-xs text-gray-400 mt-1">major routes, classes, and journey states</p>
              </motion.div>
            </div>
          </div>
        </motion.section>

        <motion.section className="mt-4 grid min-[900px]:grid-cols-3 gap-3" variants={riseIn}>
          {HELP_CARDS.map((card) => (
            <motion.div
              key={card.title}
              className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4 min-[700px]:p-5"
              whileHover={{ y: -5, scale: 1.012 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
            >
              <div className="h-10 w-10 rounded-lg bg-[#162640] border border-[#2a3d63] flex items-center justify-center text-[#9eb4ff]">
                <FontAwesomeIcon icon={card.icon} />
              </div>
              <h2 className="text-white text-base font-semibold mt-3">{card.title}</h2>
              <p className="text-gray-400 text-sm mt-2 leading-6">{card.description}</p>
              <Link
                to={card.to}
                className="inline-flex items-center mt-4 text-sm font-semibold text-[#9eb4ff] hover:text-white transition-colors"
              >
                {card.action}
                <span className="ml-1">&rarr;</span>
              </Link>
            </motion.div>
          ))}
        </motion.section>

        <motion.section className="mt-4 grid min-[1100px]:grid-cols-[1.1fr_0.9fr] gap-4" variants={riseIn}>
          <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4 min-[700px]:p-5">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-[#162640] border border-[#2a3d63] flex items-center justify-center text-[#9eb4ff]">
                <FontAwesomeIcon icon={faMessage} />
              </div>
              <h3 className="text-white text-lg font-semibold">Frequently Asked Questions</h3>
            </div>

            <div className="mt-4 space-y-2">
              {FAQ_ITEMS.map((item, index) => {
                const isOpen = activeFaq === index;

                return (
                  <motion.div
                    key={item.question}
                    className="rounded-xl border border-[#23314d] bg-[#111d34]"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: index * 0.05, ease: "easeOut" }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveFaq((prev) => (prev === index ? -1 : index))}
                      className="w-full flex items-center justify-between gap-3 px-3 min-[700px]:px-4 py-3 text-left"
                    >
                      <span className="text-white text-sm font-semibold">{item.question}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="text-gray-400"
                      >
                        <FontAwesomeIcon icon={faChevronDown} />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          className="overflow-hidden"
                          variants={faqBodyVariants}
                          initial="collapsed"
                          animate="expanded"
                          exit="collapsed"
                        >
                          <motion.div
                            className="px-3 min-[700px]:px-4 pb-3 text-sm text-gray-400 leading-6"
                            initial={{ y: -4, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -4, opacity: 0 }}
                            transition={{ duration: 0.18, ease: "easeOut" }}
                          >
                            {item.answer}
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4 min-[700px]:p-5">
            <h3 className="text-white text-lg font-semibold">Need quick direction?</h3>
            <p className="text-gray-400 text-sm mt-1">Use these support paths based on what you need right now.</p>

            <div className="mt-4 space-y-2.5">
              <Link
                to="/pnr-status"
                className="flex items-center gap-3 rounded-xl border border-[#24314d] bg-[#111d34] px-3 py-3 hover:border-[#426096] transition-colors"
              >
                <div className="h-8 w-8 rounded-lg bg-[#162640] border border-[#2a3d63] flex items-center justify-center text-[#9eb4ff]">
                  <FontAwesomeIcon icon={faFileLines} />
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Check live booking status</p>
                  <p className="text-xs text-gray-400">Find current status from booking or transaction ID.</p>
                </div>
              </Link>

              <Link
                to="/bookings"
                className="flex items-center gap-3 rounded-xl border border-[#24314d] bg-[#111d34] px-3 py-3 hover:border-[#426096] transition-colors"
              >
                <div className="h-8 w-8 rounded-lg bg-[#162640] border border-[#2a3d63] flex items-center justify-center text-[#9eb4ff]">
                  <FontAwesomeIcon icon={faCalendarCheck} />
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Manage active bookings</p>
                  <p className="text-xs text-gray-400">Cancel eligible bookings or rebook from history.</p>
                </div>
              </Link>

              <div className="flex items-center gap-3 rounded-xl border border-[#24314d] bg-[#111d34] px-3 py-3">
                <div className="h-8 w-8 rounded-lg bg-[#162640] border border-[#2a3d63] flex items-center justify-center text-[#9eb4ff]">
                  <FontAwesomeIcon icon={faShieldHalved} />
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">Secure payment support</p>
                  <p className="text-xs text-gray-400">All payment steps include validation and flow protection.</p>
                </div>
              </div>
            </div>
          </div>
        </motion.section>
      </motion.div>
    </div>
  );
}

export default HelpPage;
