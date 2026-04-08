import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faEnvelope,
  faLock,
  faTrainSubway,
  faUserPlus,
} from "@fortawesome/free-solid-svg-icons";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import banner from "../../assets/banner.png";
import bannerMobile from "../../assets/bannerMobile.png";
import { isAuthenticated, loginUser } from "../../services/authStorage";

function getSafeNextPath(rawPath) {
  const value = (rawPath || "").toString();

  if (!value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  return value;
}

function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const nextPath = useMemo(() => getSafeNextPath(searchParams.get("next")), [searchParams]);
  const reason = searchParams.get("reason") || "";
  const reasonMessage = reason === "continue-booking"
    ? "Please login to continue from selected seats."
    : reason === "bookings-access"
      ? "Please login to access your booking history."
      : "";

  useEffect(() => {
    if (isAuthenticated()) {
      navigate(nextPath, { replace: true });
    }
  }, [navigate, nextPath]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!email.trim() || !password.trim()) {
      setFormError("Email and password are required.");
      return;
    }

    setSubmitting(true);
    const result = await loginUser({
      email,
      password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error || "Unable to login right now.");
      return;
    }

    navigate(nextPath, { replace: true });
  };

  const signupPath = `/signup?next=${encodeURIComponent(nextPath)}`;

  return (
    <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10 overflow-hidden">
      <div className="mx-auto w-full max-w-330 grid min-[1100px]:grid-cols-[1.1fr_0.9fr] gap-4 min-[1100px]:gap-5 items-stretch">
        <motion.section
          className="hidden min-[1100px]:block relative overflow-hidden rounded-3xl border border-[#1f2b43] bg-[#0f1a2d]/95 min-h-160"
          initial={{ opacity: 0, x: -28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <img
            src={banner}
            alt="Railway booking visual"
            className="absolute inset-0 h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-linear-to-br from-[#09111e]/85 via-[#0b1527]/65 to-[#09111e]/88" />

          <motion.div
            className="absolute -top-14 -left-16 h-56 w-56 rounded-full bg-[#3558ff]/20 blur-3xl"
            animate={{ x: [0, 14, 0], y: [0, -8, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
          />

          <motion.div
            className="absolute -bottom-16 right-8 h-52 w-52 rounded-full bg-[#22c08c]/20 blur-3xl"
            animate={{ x: [0, -10, 0], y: [0, 10, 0], scale: [1, 1.06, 1] }}
            transition={{ duration: 5.8, repeat: Infinity, ease: "easeInOut" }}
          />

          <div className="relative z-10 h-full p-8 flex flex-col justify-end">
            <p className="inline-flex w-fit rounded-full border border-[#3a4f76] bg-[#13233f]/75 px-3 py-1 text-xs text-[#9eb4ff] font-semibold">
              Smart Railway Access
            </p>
            <h1 className="text-white text-4xl font-bold mt-4 leading-tight">
              Your next train is a
              <span className="block bg-linear-to-r from-[#b8d6ff] via-[#8fc7ff] to-[#68f0c1] bg-clip-text text-transparent">
                smooth login away
              </span>
            </h1>
            <p className="text-gray-300 text-sm mt-3 max-w-xl">
              Continue bookings securely, sync journey updates, and keep your travel profile ready for faster checkouts.
            </p>
          </div>
        </motion.section>

        <motion.section
          className="rounded-3xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4 min-[700px]:p-6 min-[1100px]:p-7"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0.05 }}
        >
          <div className="min-[1100px]:hidden mb-4 rounded-2xl border border-[#24314d] overflow-hidden relative">
            <img src={bannerMobile} alt="Railway mobile banner" className="h-28 w-full object-cover object-center" />
            <div className="absolute inset-0 bg-linear-to-r from-[#09111e]/70 to-transparent" />
            <div className="absolute inset-0 p-3 flex flex-col justify-end">
              <p className="text-white text-sm font-semibold">Book smarter with your account</p>
              <p className="text-gray-300 text-xs">Secure login to continue journey flow</p>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center rounded-full border border-[#2b3f63] bg-[#122038] px-3 py-1 text-xs text-[#9eb4ff] font-semibold">
                <FontAwesomeIcon icon={faTrainSubway} className="mr-2" />
                Customer Login
              </p>
              <h2 className="text-white text-2xl min-[700px]:text-3xl font-bold mt-4">Welcome back</h2>
              <p className="text-gray-400 text-sm mt-2">Login to continue bookings and access your saved journey profile.</p>
            </div>
          </div>

          <AnimatePresence>
            {reasonMessage && (
              <motion.div
                className="mt-4 rounded-xl border border-[#36537f] bg-[#132645] px-3 py-2 text-xs text-[#b8d2ff]"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                {reasonMessage}
              </motion.div>
            )}
          </AnimatePresence>

          <form className="mt-5 space-y-3" onSubmit={handleSubmit}>
            <label className="block text-xs text-gray-400">
              Email
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faEnvelope} className="text-gray-500 text-xs" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                  autoComplete="email"
                />
              </div>
            </label>

            <label className="block text-xs text-gray-400">
              Password
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faLock} className="text-gray-500 text-xs" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                  autoComplete="current-password"
                />
              </div>
            </label>

            {formError && (
              <motion.p
                className="text-xs text-[#ff8aa2]"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {formError}
              </motion.p>
            )}

            <motion.button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#5b44ea] py-2.5 text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
              whileTap={{ scale: 0.985 }}
            >
              {submitting ? "Logging in..." : "Login and Continue"}
            </motion.button>
          </form>

          <div className="mt-4 rounded-xl border border-[#223252] bg-[#111d33]/70 px-3 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-white font-semibold">New here?</p>
              <p className="text-xs text-gray-400 mt-0.5">Create an account for faster train booking checkout.</p>
            </div>
            <Link
              to={signupPath}
              className="inline-flex items-center rounded-lg border border-[#345188] bg-[#152745] px-3 py-2 text-xs text-[#bdd1ff] font-semibold hover:text-white transition-colors"
            >
              <FontAwesomeIcon icon={faUserPlus} className="mr-1.5" />
              Sign Up
            </Link>
          </div>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-4 text-xs text-gray-500 hover:text-gray-300 transition-colors inline-flex items-center"
          >
            Skip for now
            <FontAwesomeIcon icon={faArrowRight} className="ml-1" />
          </button>
        </motion.section>
      </div>
    </div>
  );
}

export default LoginPage;
