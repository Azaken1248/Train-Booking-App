import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCity,
  faEnvelope,
  faIdBadge,
  faLock,
  faPhone,
  faTrainSubway,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import banner from "../../assets/banner.png";
import bannerMobile from "../../assets/bannerMobile.png";
import { isAuthenticated, registerUser } from "../../services/authStorage";

const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"];

function getSafeNextPath(rawPath) {
  const value = (rawPath || "").toString();

  if (!value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  return value;
}

function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "Prefer not to say",
    city: "",
    password: "",
    confirmPassword: "",
  });

  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const nextPath = useMemo(() => getSafeNextPath(searchParams.get("next")), [searchParams]);

  useEffect(() => {
    if (isAuthenticated()) {
      navigate(nextPath, { replace: true });
    }
  }, [navigate, nextPath]);

  const handleChange = (field, value) => {
    setFormError("");
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (formData.password !== formData.confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    const result = await registerUser({
      fullName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,
      city: formData.city,
      password: formData.password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error || "Unable to create account right now.");
      return;
    }

    navigate(nextPath, { replace: true });
  };

  const loginPath = `/login?next=${encodeURIComponent(nextPath)}`;

  return (
    <div className="min-h-screen bg-[#09111e] px-3 min-[700px]:px-6 min-[1100px]:px-8 pt-3 min-[1100px]:pt-24 pb-20 min-[1100px]:pb-10 overflow-hidden">
      <div className="mx-auto w-full max-w-330 grid min-[1100px]:grid-cols-[1.05fr_0.95fr] gap-4 min-[1100px]:gap-5 items-stretch">
        <motion.section
          className="hidden min-[1100px]:block relative overflow-hidden rounded-3xl border border-[#1f2b43] bg-[#0f1a2d]/95 min-h-170"
          initial={{ opacity: 0, x: -28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <img
            src={banner}
            alt="Railway booking visual"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-linear-to-br from-[#08101d]/90 via-[#0a1527]/70 to-[#09111e]/90" />


          <div className="relative z-10 h-full p-8 flex flex-col justify-end">
            <p className="inline-flex w-fit rounded-full border border-[#3a4f76] bg-[#13233f]/75 px-3 py-1 text-xs text-[#9eb4ff] font-semibold">
              Railway Account Setup
            </p>
            <h1 className="text-white text-4xl font-bold mt-4 leading-tight">
              Create your travel identity
              <span className="block bg-linear-to-r from-[#b8d6ff] via-[#8fc7ff] to-[#68f0c1] bg-clip-text text-transparent">
                for faster bookings
              </span>
            </h1>
            <p className="text-gray-300 text-sm mt-3 max-w-xl">
              Your saved profile details reduce checkout friction when booking passengers, contact information, and future journeys.
            </p>
          </div>
        </motion.section>

        <motion.section
          className="rounded-3xl border border-[#1f2b43] bg-[#0f1a2d]/95 p-4 min-[700px]:p-6"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0.05 }}
        >
          <div className="min-[1100px]:hidden mb-4 rounded-2xl border border-[#24314d] overflow-hidden relative">
            <img src={bannerMobile} alt="Railway mobile banner" className="h-28 w-full object-cover object-center" />
            <div className="absolute inset-0 bg-linear-to-r from-[#09111e]/70 to-transparent" />
            <div className="absolute inset-0 p-3 flex flex-col justify-end">
              <p className="text-white text-sm font-semibold">Create account to continue booking</p>
              <p className="text-gray-300 text-xs">Your details stay on this device for now</p>
            </div>
          </div>

          <p className="inline-flex items-center rounded-full border border-[#2b3f63] bg-[#122038] px-3 py-1 text-xs text-[#9eb4ff] font-semibold">
            <FontAwesomeIcon icon={faTrainSubway} className="mr-2" />
            Passenger Account Registration
          </p>

          <h2 className="text-white text-2xl min-[700px]:text-3xl font-bold mt-4">Create your account</h2>
          <p className="text-gray-400 text-sm mt-2">Add profile details used often in train bookings.</p>

          <form className="mt-5 grid grid-cols-1 min-[700px]:grid-cols-2 gap-3" onSubmit={handleSubmit}>
            <label className="text-xs text-gray-400 min-[700px]:col-span-2">
              Full Name
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faUser} className="text-gray-500 text-xs" />
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(event) => handleChange("fullName", event.target.value)}
                  placeholder="Rahul Sharma"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                  autoComplete="name"
                />
              </div>
            </label>

            <label className="text-xs text-gray-400">
              Email
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faEnvelope} className="text-gray-500 text-xs" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(event) => handleChange("email", event.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                  autoComplete="email"
                />
              </div>
            </label>

            <label className="text-xs text-gray-400">
              Phone
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faPhone} className="text-gray-500 text-xs" />
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(event) => handleChange("phone", event.target.value)}
                  placeholder="10-digit number"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                  autoComplete="tel"
                />
              </div>
            </label>

            <label className="text-xs text-gray-400">
              Date of Birth
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faIdBadge} className="text-gray-500 text-xs" />
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(event) => handleChange("dateOfBirth", event.target.value)}
                  className="w-full bg-transparent text-sm text-white outline-none"
                  style={{ colorScheme: "dark" }}
                />
              </div>
            </label>

            <label className="text-xs text-gray-400">
              Gender
              <select
                value={formData.gender}
                onChange={(event) => handleChange("gender", event.target.value)}
                className="mt-1 w-full rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 text-sm text-white outline-none focus:border-[#5b44ea]"
              >
                {GENDER_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>

            <label className="text-xs text-gray-400 min-[700px]:col-span-2">
              City
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faCity} className="text-gray-500 text-xs" />
                <input
                  type="text"
                  value={formData.city}
                  onChange={(event) => handleChange("city", event.target.value)}
                  placeholder="Current city"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                />
              </div>
            </label>

            <label className="text-xs text-gray-400">
              Password
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faLock} className="text-gray-500 text-xs" />
                <input
                  type="password"
                  value={formData.password}
                  onChange={(event) => handleChange("password", event.target.value)}
                  placeholder="Minimum 8 chars"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                  autoComplete="new-password"
                />
              </div>
            </label>

            <label className="text-xs text-gray-400">
              Confirm Password
              <div className="mt-1 rounded-xl border border-[#24314d] bg-[#121f38] px-3 py-2 flex items-center gap-2 focus-within:border-[#5b44ea] transition-colors">
                <FontAwesomeIcon icon={faLock} className="text-gray-500 text-xs" />
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(event) => handleChange("confirmPassword", event.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                  autoComplete="new-password"
                />
              </div>
            </label>

            {formError && (
              <motion.p
                className="min-[700px]:col-span-2 text-xs text-[#ff8aa2]"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {formError}
              </motion.p>
            )}

            <motion.button
              type="submit"
              disabled={submitting}
              className="min-[700px]:col-span-2 mt-1 w-full rounded-xl bg-[#5b44ea] py-2.5 text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
              whileTap={{ scale: 0.985 }}
            >
              {submitting ? "Creating account..." : "Create Account and Continue"}
            </motion.button>
          </form>

          <div className="mt-4 rounded-xl border border-[#223252] bg-[#111d33]/70 px-3 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-white font-semibold">Already registered?</p>
              <p className="text-xs text-gray-400 mt-0.5">Use your credentials to continue your booking flow.</p>
            </div>
            <Link
              to={loginPath}
              className="inline-flex items-center rounded-lg border border-[#345188] bg-[#152745] px-3 py-2 text-xs text-[#bdd1ff] font-semibold hover:text-white transition-colors"
            >
              Login
              <FontAwesomeIcon icon={faArrowRight} className="ml-1.5" />
            </Link>
          </div>
        </motion.section>
      </div>
    </div>
  );
}

export default SignupPage;
