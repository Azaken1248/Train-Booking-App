const AUTH_USERS_STORAGE_KEY = "railway_auth_users_v1";
const AUTH_SESSION_STORAGE_KEY = "railway_auth_session_v1";
const AUTH_EVENT = "railway_auth_session_updated";
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"];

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

function normalizeEmail(value) {
  return normalize(value).toLowerCase();
}

function normalizePhone(value) {
  return normalize(value).replace(/\D/g, "").slice(-10);
}

function toHex(input) {
  return Array.from(input).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fallbackHash(value) {
  let hash = 0;

  for (let i = 0; i < value.length; i += 1) {
    hash = ((hash << 5) - hash) + value.charCodeAt(i);
    hash |= 0;
  }

  return String(Math.abs(hash));
}

async function sha256Hex(value) {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest("SHA-256", encoded);
    return toHex(new Uint8Array(digest));
  }

  return fallbackHash(value);
}

function randomTokenPart() {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return toHex(bytes);
  }

  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
}

function bytesToBase64(bytes) {
  let binary = "";

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary);
}

function base64UrlEncode(value) {
  const encoded = new TextEncoder().encode(value);
  return bytesToBase64(encoded)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function encodeJwtSegment(objectValue) {
  return base64UrlEncode(JSON.stringify(objectValue));
}

function emitAuthSessionChanged() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent(AUTH_EVENT));
}

function sanitizeUserRecord(item) {
  if (!item || typeof item !== "object") {
    return null;
  }

  const id = normalize(item.id);
  const fullName = normalize(item.fullName);
  const email = normalizeEmail(item.email);
  const phone = normalizePhone(item.phone);
  const passwordHash = normalize(item.passwordHash);
  const passwordSalt = normalize(item.passwordSalt);

  if (!id || !fullName || !email || !phone || !passwordHash || !passwordSalt) {
    return null;
  }

  return {
    id,
    fullName,
    email,
    phone,
    dateOfBirth: normalize(item.dateOfBirth),
    gender: normalize(item.gender),
    city: normalize(item.city),
    createdAt: Number(item.createdAt) || Date.now(),
    passwordHash,
    passwordSalt,
  };
}

function getStoredUsers() {
  if (!canUseStorage()) {
    return [];
  }

  const parsed = safeParseJSON(window.localStorage.getItem(AUTH_USERS_STORAGE_KEY));
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.map((item) => sanitizeUserRecord(item)).filter(Boolean);
}

function saveStoredUsers(users) {
  if (!canUseStorage()) {
    return [];
  }

  const nextUsers = Array.isArray(users)
    ? users.map((item) => sanitizeUserRecord(item)).filter(Boolean)
    : [];

  window.localStorage.setItem(AUTH_USERS_STORAGE_KEY, JSON.stringify(nextUsers));
  return nextUsers;
}

function buildPublicUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    dateOfBirth: user.dateOfBirth,
    gender: user.gender,
    city: user.city,
  };
}

function buildPseudoJwtToken(publicUser, issuedAt, expiresAt) {
  const header = encodeJwtSegment({ alg: "HS256", typ: "JWT" });
  const payload = encodeJwtSegment({
    sub: publicUser.id,
    name: publicUser.fullName,
    email: publicUser.email,
    phone: publicUser.phone,
    iat: Math.floor(issuedAt / 1000),
    exp: Math.floor(expiresAt / 1000),
    iss: "railway-booking-app",
    aud: "railway-customers",
  });

  const signatureSeed = `${header}.${payload}.${randomTokenPart()}`;
  const signature = base64UrlEncode(signatureSeed).slice(0, 43);

  return `${header}.${payload}.${signature}`;
}

function sanitizeSession(rawSession) {
  if (!rawSession || typeof rawSession !== "object") {
    return null;
  }

  const token = normalize(rawSession.token);
  const issuedAt = Number(rawSession.issuedAt) || 0;
  const expiresAt = Number(rawSession.expiresAt) || 0;
  const user = rawSession.user && typeof rawSession.user === "object" ? rawSession.user : null;

  if (!token || !issuedAt || !expiresAt || !user?.id) {
    return null;
  }

  return {
    token,
    issuedAt,
    expiresAt,
    user: {
      id: normalize(user.id),
      fullName: normalize(user.fullName),
      email: normalizeEmail(user.email),
      phone: normalizePhone(user.phone),
      dateOfBirth: normalize(user.dateOfBirth),
      gender: normalize(user.gender),
      city: normalize(user.city),
    },
  };
}

function persistSession(session) {
  if (!canUseStorage()) {
    return null;
  }

  const sanitizedSession = sanitizeSession(session);
  if (!sanitizedSession) {
    return null;
  }

  window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(sanitizedSession));
  emitAuthSessionChanged();
  return sanitizedSession;
}

function buildSessionFromUser(user) {
  const publicUser = buildPublicUser(user);
  const issuedAt = Date.now();
  const expiresAt = issuedAt + SESSION_MAX_AGE_MS;
  const token = buildPseudoJwtToken(publicUser, issuedAt, expiresAt);

  return {
    token,
    issuedAt,
    expiresAt,
    user: publicUser,
  };
}

function validateRegistrationPayload(payload) {
  const fullName = normalize(payload?.fullName);
  const email = normalizeEmail(payload?.email);
  const phone = normalizePhone(payload?.phone);
  const dateOfBirth = normalize(payload?.dateOfBirth);
  const gender = normalize(payload?.gender);
  const city = normalize(payload?.city);
  const password = normalize(payload?.password);

  if (!fullName || fullName.length < 2 || !/^[a-zA-Z][a-zA-Z .'-]*$/.test(fullName)) {
    return "Enter a valid full name.";
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }

  if (phone.length !== 10) {
    return "Enter a valid 10-digit phone number.";
  }

  if (!dateOfBirth) {
    return "Date of birth is required.";
  }

  const parsedDob = new Date(dateOfBirth);
  if (Number.isNaN(parsedDob.getTime())) {
    return "Date of birth is invalid.";
  }

  if (!GENDER_OPTIONS.includes(gender)) {
    return "Select a valid gender option.";
  }

  if (!city || city.length < 2) {
    return "Enter your city for profile setup.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return "Password must include letters and numbers.";
  }

  return "";
}

export function getAuthSession() {
  if (!canUseStorage()) {
    return null;
  }

  const parsed = safeParseJSON(window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY));
  const session = sanitizeSession(parsed);

  if (!session) {
    return null;
  }

  if (session.expiresAt <= Date.now()) {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    emitAuthSessionChanged();
    return null;
  }

  return session;
}

export function getAuthenticatedUser() {
  const session = getAuthSession();
  return session?.user || null;
}

export function isAuthenticated() {
  return Boolean(getAuthSession());
}

export async function registerUser(payload) {
  if (!canUseStorage()) {
    return { ok: false, error: "Storage is unavailable." };
  }

  const validationError = validateRegistrationPayload(payload);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const email = normalizeEmail(payload.email);
  const phone = normalizePhone(payload.phone);
  const users = getStoredUsers();

  if (users.some((user) => user.email === email)) {
    return { ok: false, error: "An account with this email already exists." };
  }

  if (users.some((user) => user.phone === phone)) {
    return { ok: false, error: "An account with this phone number already exists." };
  }

  const passwordSalt = randomTokenPart();
  const passwordHash = await sha256Hex(`${passwordSalt}:${payload.password}`);

  const userRecord = {
    id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    fullName: normalize(payload.fullName).replace(/\s+/g, " "),
    email,
    phone,
    dateOfBirth: normalize(payload.dateOfBirth),
    gender: normalize(payload.gender),
    city: normalize(payload.city),
    createdAt: Date.now(),
    passwordSalt,
    passwordHash,
  };

  saveStoredUsers([userRecord, ...users]);
  const session = persistSession(buildSessionFromUser(userRecord));

  if (!session) {
    return { ok: false, error: "Unable to create a login session." };
  }

  return {
    ok: true,
    user: session.user,
    token: session.token,
    session,
  };
}

export async function loginUser({ email, password }) {
  if (!canUseStorage()) {
    return { ok: false, error: "Storage is unavailable." };
  }

  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = normalize(password);

  if (!normalizedEmail || !normalizedPassword) {
    return { ok: false, error: "Email and password are required." };
  }

  const users = getStoredUsers();
  const existingUser = users.find((user) => user.email === normalizedEmail);

  if (!existingUser) {
    return { ok: false, error: "No account found for this email." };
  }

  const incomingHash = await sha256Hex(`${existingUser.passwordSalt}:${normalizedPassword}`);

  if (incomingHash !== existingUser.passwordHash) {
    return { ok: false, error: "Invalid password. Please try again." };
  }

  const session = persistSession(buildSessionFromUser(existingUser));

  if (!session) {
    return { ok: false, error: "Unable to create a login session." };
  }

  return {
    ok: true,
    user: session.user,
    token: session.token,
    session,
  };
}

export function logoutUser() {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  emitAuthSessionChanged();
}

export function subscribeToAuthSession(listener) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const callback = typeof listener === "function" ? listener : () => {};

  const handler = () => {
    callback(getAuthSession());
  };

  window.addEventListener(AUTH_EVENT, handler);

  return () => {
    window.removeEventListener(AUTH_EVENT, handler);
  };
}
