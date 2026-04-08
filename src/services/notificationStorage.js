const NOTIFICATIONS_STORAGE_KEY = "railway_notifications_v1";
const NOTIFICATIONS_EVENT = "railway_notifications_updated";
const MAX_NOTIFICATIONS = 80;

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

function normalizeNotification(item) {
  if (!item || typeof item !== "object") {
    return null;
  }

  const createdAt = Number(item.createdAt) || Date.now();

  return {
    id: normalize(item.id) || `ntf_${createdAt}_${Math.random().toString(36).slice(2, 7)}`,
    title: normalize(item.title) || "Railway update",
    message: normalize(item.message),
    kind: normalize(item.kind).toLowerCase() || "info",
    actionPath: normalize(item.actionPath),
    bookingId: normalize(item.bookingId),
    createdAt,
    read: Boolean(item.read),
    readAt: item.readAt ? Number(item.readAt) || null : null,
  };
}

function emitNotificationsChanged() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_EVENT));
}

function getNotificationHistory() {
  if (!canUseStorage()) {
    return [];
  }

  const parsed = safeParseJSON(window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY));
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .map((item) => normalizeNotification(item))
    .filter(Boolean)
    .slice(0, MAX_NOTIFICATIONS);
}

function saveNotificationHistory(notifications) {
  if (!canUseStorage()) {
    return [];
  }

  const nextNotifications = Array.isArray(notifications)
    ? notifications
      .map((item) => normalizeNotification(item))
      .filter(Boolean)
      .slice(0, MAX_NOTIFICATIONS)
    : [];

  window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(nextNotifications));
  emitNotificationsChanged();

  return nextNotifications;
}

export function getAllNotifications() {
  const notifications = getNotificationHistory();

  return [...notifications].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

export function getUnreadNotificationCount() {
  return getNotificationHistory().filter((item) => !item.read).length;
}

export function addNotification(payload = {}) {
  if (!canUseStorage()) {
    return null;
  }

  const createdAt = Date.now();
  const record = normalizeNotification({
    ...payload,
    id: `ntf_${createdAt}_${Math.random().toString(36).slice(2, 9)}`,
    createdAt,
    read: false,
    readAt: null,
  });

  const history = getNotificationHistory();
  saveNotificationHistory([record, ...history]);

  return record;
}

export function markNotificationAsRead(notificationId) {
  if (!canUseStorage()) {
    return null;
  }

  const targetId = normalize(notificationId);
  if (!targetId) {
    return null;
  }

  let updatedNotification = null;
  const now = Date.now();

  const nextNotifications = getNotificationHistory().map((notification) => {
    if (notification.id !== targetId || notification.read) {
      return notification;
    }

    updatedNotification = {
      ...notification,
      read: true,
      readAt: now,
    };

    return updatedNotification;
  });

  if (!updatedNotification) {
    return null;
  }

  saveNotificationHistory(nextNotifications);
  return updatedNotification;
}

export function markAllNotificationsRead() {
  if (!canUseStorage()) {
    return 0;
  }

  const history = getNotificationHistory();
  const unreadCount = history.reduce((count, item) => count + (item.read ? 0 : 1), 0);

  if (unreadCount === 0) {
    return 0;
  }

  const now = Date.now();
  const nextNotifications = history.map((notification) => (
    notification.read
      ? notification
      : {
        ...notification,
        read: true,
        readAt: now,
      }
  ));

  saveNotificationHistory(nextNotifications);
  return unreadCount;
}

export function subscribeToNotifications(listener) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const callback = typeof listener === "function" ? listener : () => {};

  const handler = () => {
    callback(getAllNotifications());
  };

  window.addEventListener(NOTIFICATIONS_EVENT, handler);

  return () => {
    window.removeEventListener(NOTIFICATIONS_EVENT, handler);
  };
}
