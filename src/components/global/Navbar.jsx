import headerIcon from "../../assets/headerIcon.svg";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { AnimatePresence, motion } from "framer-motion";
import {
  faBell,
  faCalendarCheck,
  faChevronDown,
  faFileLines,
  faHeadset,
  faHouse,
  faRightFromBracket,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  getAllNotifications,
  markAllNotificationsRead,
  markNotificationAsRead,
  subscribeToNotifications,
} from "../../services/notificationStorage";
import {
  getAuthSession,
  logoutUser,
  subscribeToAuthSession,
} from "../../services/authStorage";

function getUserInitials(fullName) {
  const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "U";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatNotificationTime(createdAt) {
  const createdTimestamp = Number(createdAt) || 0;
  if (!createdTimestamp) {
    return "Just now";
  }

  const diffMs = Date.now() - createdTimestamp;

  if (diffMs < 60 * 1000) {
    return "Just now";
  }

  if (diffMs < 60 * 60 * 1000) {
    const minutes = Math.round(diffMs / (60 * 1000));
    return `${minutes}m ago`;
  }

  if (diffMs < 24 * 60 * 60 * 1000) {
    const hours = Math.round(diffMs / (60 * 60 * 1000));
    return `${hours}h ago`;
  }

  return new Date(createdTimestamp).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
}

function getKindBadgeClass(kind) {
  if (kind === "success") {
    return "bg-[#153d2b] text-[#57e296]";
  }

  if (kind === "warning") {
    return "bg-[#3d2c15] text-[#f9be62]";
  }

  return "bg-[#1f2a43] text-[#a6b6d9]";
}

const panelVariants = {
  hidden: { opacity: 0, y: -10, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.2,
      ease: "easeOut",
      when: "beforeChildren",
      staggerChildren: 0.05,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.97,
    transition: { duration: 0.16, ease: "easeIn" },
  },
};

const listItemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: "easeOut" },
  },
};

function NotificationPanel({
  notifications,
  unreadCount,
  onMarkAllRead,
  onSelectNotification,
  onClose,
}) {
  return (
    <motion.div
      className="rounded-2xl border border-[#2a3b5d] bg-[#0f1a2d]/95 shadow-[0_20px_40px_rgba(2,8,20,0.55)] backdrop-blur-sm"
      variants={panelVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#24314d]">
        <div>
          <p className="text-white text-sm font-semibold">Notifications</p>
          <p className="text-xs text-gray-400 mt-0.5">{unreadCount} unread updates</p>
        </div>

        <button
          type="button"
          onClick={onMarkAllRead}
          className="text-xs font-semibold text-[#9eb4ff] hover:text-white transition-colors"
          disabled={unreadCount === 0}
        >
          Mark all read
        </button>
      </div>

      {notifications.length === 0 ? (
        <motion.div
          className="px-4 py-8 text-center"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <p className="text-gray-300 text-sm font-semibold">No alerts yet</p>
          <p className="text-gray-500 text-xs mt-1">Booking updates will appear here.</p>
        </motion.div>
      ) : (
        <motion.div className="max-h-80 overflow-y-auto scrollbar-hide">
          {notifications.map((notification) => (
            <motion.button
              layout
              key={notification.id}
              type="button"
              onClick={() => onSelectNotification(notification)}
              className="w-full text-left px-4 py-3 border-b border-[#1f2a42] hover:bg-[#14223a] transition-colors"
              variants={listItemVariants}
              whileHover={{ x: 2 }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${getKindBadgeClass(notification.kind)}`}>
                    {(notification.kind || "info").toUpperCase()}
                  </p>
                  <p className="text-sm text-white font-semibold mt-1 truncate">{notification.title}</p>
                  <p className="text-xs text-gray-400 mt-1 leading-5">{notification.message || "Open for details"}</p>
                  <p className="text-[11px] text-gray-500 mt-1">{formatNotificationTime(notification.createdAt)}</p>
                </div>

                {!notification.read && (
                  <motion.span
                    className="mt-1 h-2.5 w-2.5 rounded-full bg-red-500 shrink-0"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  />
                )}
              </div>
            </motion.button>
          ))}
        </motion.div>
      )}

      <motion.button
        type="button"
        onClick={onClose}
        className="w-full py-2 text-xs font-semibold text-gray-300 hover:text-white transition-colors"
        whileTap={{ scale: 0.98 }}
      >
        Close
      </motion.button>
    </motion.div>
  );
}

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [authSession, setAuthSession] = useState(() => getAuthSession());
  const [desktopPanelOpen, setDesktopPanelOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const desktopNotificationRef = useRef(null);
  const mobileNotificationRef = useRef(null);
  const accountMenuRef = useRef(null);

  const navItems = [
    { name: "Home", path: "/", icon: faHouse },
    { name: "My Bookings", path: "/bookings", icon: faCalendarCheck },
    { name: "PNR Status", path: "/pnr-status", icon: faFileLines },
    { name: "Help", path: "/help", icon: faHeadset },
  ];

  const isItemActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }

    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  useEffect(() => {
    setNotifications(getAllNotifications());

    const unsubscribe = subscribeToNotifications((nextNotifications) => {
      setNotifications(nextNotifications);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    setAuthSession(getAuthSession());

    const unsubscribe = subscribeToAuthSession((nextSession) => {
      setAuthSession(nextSession);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    setDesktopPanelOpen(false);
    setMobilePanelOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!desktopPanelOpen && !mobilePanelOpen && !accountMenuOpen) {
      return undefined;
    }

    const handleClickOutside = (event) => {
      const target = event.target;

      if (
        desktopNotificationRef.current?.contains(target)
        || mobileNotificationRef.current?.contains(target)
        || accountMenuRef.current?.contains(target)
      ) {
        return;
      }

      setDesktopPanelOpen(false);
      setMobilePanelOpen(false);
      setAccountMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [desktopPanelOpen, mobilePanelOpen, accountMenuOpen]);

  const unreadCount = useMemo(
    () => notifications.reduce((count, item) => count + (item.read ? 0 : 1), 0),
    [notifications],
  );

  const handleMarkAllRead = () => {
    const markedCount = markAllNotificationsRead();

    if (markedCount > 0) {
      setNotifications(getAllNotifications());
    }
  };

  const handleSelectNotification = (notification) => {
    if (!notification?.read) {
      markNotificationAsRead(notification.id);
    }

    setNotifications(getAllNotifications());
    setDesktopPanelOpen(false);
    setMobilePanelOpen(false);

    if (notification?.actionPath) {
      navigate(notification.actionPath);
    }
  };

  const currentUser = authSession?.user || null;
  const currentUserName = currentUser?.fullName || "Guest";
  const currentUserInitials = getUserInitials(currentUserName);

  const handleLogout = () => {
    logoutUser();
    setAccountMenuOpen(false);
    navigate("/");
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.5, ease: "easeOut" }
    }
  };

  const mobileItemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: "easeOut" }
    }
  };

  return (
    <>
      <motion.nav
        className="w-full p-3 md:p-4 px-4 lg:px-6 xl:px-8 hidden min-[1100px]:flex items-center justify-between fixed top-0 left-0 right-0 z-50 h-16 xl:h-20 backdrop-blur-lg border-b border-white/20"
        style={{ backgroundColor: "rgba(5, 15, 28, 0.7)" }}
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <motion.div
          className="flex items-center space-x-2 xl:space-x-3"
          variants={itemVariants}
          initial="hidden"
          animate="visible"
        >
          <img src={headerIcon} alt="Railway Logo" className="h-9 w-9 xl:h-10 xl:w-10 bg-indigo-600 rounded-lg p-1.5" />
          <div className="flex flex-col">
            <span className="text-white font-bold text-lg xl:text-xl tracking-wide leading-none">RAILWAY</span>
            <span className="hidden xl:block text-gray-400 text-[10px] font-semibold tracking-wider mt-1">BOOK YOUR JOURNEY</span>
          </div>
        </motion.div>

        <motion.ul
          className="flex items-center space-x-5 xl:space-x-8 text-xs xl:text-sm font-medium"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {navItems.map((item, index) => (
            <motion.li key={index} variants={itemVariants}>
              <Link
                to={item.path}
                className={`transition-colors duration-200 ${isItemActive(item.path) ? "text-indigo-500" : "text-gray-400 hover:text-white"}`}
              >
                {item.name}
              </Link>
            </motion.li>
          ))}
        </motion.ul>

        <motion.div
          className="flex items-center space-x-4 xl:space-x-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="relative" ref={desktopNotificationRef}>
            <motion.button
              type="button"
              onClick={() => {
                setDesktopPanelOpen((prev) => !prev);
                setAccountMenuOpen(false);
              }}
              className="relative text-gray-400 hover:text-white transition-colors"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
            >
              <FontAwesomeIcon icon={faBell} className="text-lg xl:text-xl" />
              {unreadCount > 0 && (
                <motion.span
                  className="absolute -top-1 -right-0.5 h-2.5 w-2.5 bg-red-500 rounded-full"
                  initial={{ scale: 0.8, opacity: 0.85 }}
                  animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                ></motion.span>
              )}
            </motion.button>

            <AnimatePresence>
              {desktopPanelOpen && (
                <motion.div
                  className="absolute right-0 top-[calc(100%+12px)] w-96"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                >
                  <NotificationPanel
                    notifications={notifications}
                    unreadCount={unreadCount}
                    onMarkAllRead={handleMarkAllRead}
                    onSelectNotification={handleSelectNotification}
                    onClose={() => setDesktopPanelOpen(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {currentUser ? (
            <div className="relative" ref={accountMenuRef}>
              <motion.button
                type="button"
                onClick={() => {
                  setAccountMenuOpen((prev) => !prev);
                  setDesktopPanelOpen(false);
                }}
                className="flex items-center space-x-3 cursor-pointer group"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="h-8 w-8 xl:h-9 xl:w-9 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-xs xl:text-sm">
                  {currentUserInitials}
                </div>
                <span className="hidden xl:block text-white font-medium text-sm group-hover:text-gray-300 transition-colors max-w-42 truncate">
                  {currentUserName}
                </span>
                <motion.span animate={{ rotate: accountMenuOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <FontAwesomeIcon icon={faChevronDown} className="text-gray-400 text-xs group-hover:text-gray-300 transition-colors" />
                </motion.span>
              </motion.button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    className="absolute right-0 top-[calc(100%+12px)] w-68 rounded-2xl border border-[#2a3b5d] bg-[#0f1a2d]/95 p-3 shadow-[0_20px_40px_rgba(2,8,20,0.55)]"
                    initial={{ opacity: 0, y: -10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                  >
                    <p className="text-white text-sm font-semibold truncate">{currentUserName}</p>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{currentUser.email}</p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link
                        to="/bookings"
                        onClick={() => setAccountMenuOpen(false)}
                        className="rounded-lg border border-[#294170] bg-[#14223b] px-2.5 py-2 text-xs text-[#9eb4ff] text-center font-semibold hover:text-white transition-colors"
                      >
                        My Bookings
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="rounded-lg border border-[#52324e] bg-[#2a1726] px-2.5 py-2 text-xs text-[#ff9fb3] font-semibold hover:text-white transition-colors"
                      >
                        Logout
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg border border-[#334f82] bg-[#132442] px-3 py-2 text-xs text-[#bdd1ff] font-semibold hover:text-white transition-colors"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-[#5b44ea] px-3 py-2 text-xs text-white font-semibold hover:opacity-90 transition-opacity"
              >
                Sign Up
              </Link>
            </div>
          )}
        </motion.div>
      </motion.nav>

      <motion.div
        className="min-[1100px]:hidden sticky top-0 z-45 border-b border-white/15 backdrop-blur-lg"
        style={{ backgroundColor: "rgba(5, 15, 28, 0.78)" }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <div className="px-3 min-[700px]:px-5 py-2.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <img src={headerIcon} alt="Railway Logo" className="h-7 w-7 rounded-md bg-indigo-600 p-1" />
            <span className="text-white text-xs min-[700px]:text-sm font-semibold tracking-wide truncate">RAILWAY</span>
          </Link>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              onClick={() => setMobilePanelOpen((prev) => !prev)}
              className="relative rounded-lg border border-[#273a5f] bg-[#122139] px-2.5 py-1.5 text-xs text-[#bdd1ff] font-semibold"
              whileTap={{ scale: 0.95 }}
            >
              <FontAwesomeIcon icon={faBell} className="mr-1" /> Alerts
              {unreadCount > 0 && (
                <motion.span
                  className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-500"
                  initial={{ scale: 0.8, opacity: 0.85 }}
                  animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
            </motion.button>

            {currentUser ? (
              <motion.button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-[#52324e] bg-[#2a1726] px-2.5 py-1.5 text-xs text-[#ff9fb3] font-semibold"
                whileTap={{ scale: 0.95 }}
              >
                <FontAwesomeIcon icon={faRightFromBracket} className="mr-1" /> Logout
              </motion.button>
            ) : (
              <Link
                to="/login"
                className="rounded-lg border border-[#334f82] bg-[#132442] px-2.5 py-1.5 text-xs text-[#bdd1ff] font-semibold"
              >
                <FontAwesomeIcon icon={faUser} className="mr-1" /> Login
              </Link>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {mobilePanelOpen && (
          <motion.div
            className="min-[1100px]:hidden fixed inset-0 bg-black/35 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>

      <motion.nav
        className="min-[1100px]:hidden fixed bottom-0 left-0 right-0 border-t border-white/20 flex items-center justify-around py-2 min-[700px]:py-2.5 px-2 z-50 w-full overflow-x-auto backdrop-blur-lg"
        style={{ backgroundColor: "rgba(5, 15, 28, 0.7)" }}
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
      >
        {navItems.map((item, index) => (
          <motion.div
            key={index}
            className={`flex flex-col items-center gap-0.5 py-1.5 px-2 rounded shrink-0 transition-colors duration-200 ${
              isItemActive(item.path) ? "text-indigo-500" : "text-gray-400 hover:text-white"
            }`}
            variants={mobileItemVariants}
            initial="hidden"
            animate="visible"
            transition={{ delay: index * 0.08 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link to={item.path} className="flex flex-col items-center gap-0.5">
              <FontAwesomeIcon icon={item.icon} className="text-base" />
              <span className="text-[10px] min-[700px]:text-[11px] font-semibold text-center whitespace-nowrap">{item.name}</span>
            </Link>
          </motion.div>
        ))}
      </motion.nav>

      <AnimatePresence>
        {mobilePanelOpen && (
          <motion.div
            className="min-[1100px]:hidden fixed left-3 right-3 top-14 z-50"
            ref={mobileNotificationRef}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <NotificationPanel
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkAllRead={handleMarkAllRead}
              onSelectNotification={handleSelectNotification}
              onClose={() => setMobilePanelOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
