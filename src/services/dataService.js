const DATA_BASE_PATH = "/data";
const SIMULATED_API_DELAY_MS = 180;
const SEAT_ROW_COUNT = 6;
const SEATS_PER_SIDE = 3;

const wait = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

async function fetchJson(relativePath) {
  const response = await fetch(`${DATA_BASE_PATH}/${relativePath}`);
  if (!response.ok) {
    throw new Error(`Failed to load ${relativePath}: ${response.status}`);
  }
  return response.json();
}

function normalize(value) {
  return value?.toString().trim().toLowerCase() || "";
}

function hashString(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) - hash) + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function buildSeatRows(startSeat = 21) {
  const rows = [];
  let nextSeat = startSeat;

  for (let rowIndex = 0; rowIndex < SEAT_ROW_COUNT; rowIndex += 1) {
    const left = [];
    const right = [];

    for (let i = 0; i < SEATS_PER_SIDE; i += 1) {
      left.push(nextSeat);
      nextSeat += 1;
    }

    for (let i = 0; i < SEATS_PER_SIDE; i += 1) {
      right.push(nextSeat);
      nextSeat += 1;
    }

    rows.push({ left, right });
  }

  return rows;
}

function buildSeatStatus(trainNumber, coachCode, seatNumber) {
  const seed = hashString(`${trainNumber}-${coachCode}-${seatNumber}`) % 100;
  return seed < 34 ? "available" : "booked";
}

function getRouteCountFromTrains(route, trains) {
  const routeFrom = normalize(route.fromCode || route.from);
  const routeTo = normalize(route.toCode || route.to);

  return trains.filter((train) => {
    const routeFromMatch =
      normalize(train.fromCode) === routeFrom ||
      normalize(train.fromCity) === routeFrom;

    const routeToMatch =
      normalize(train.toCode) === routeTo ||
      normalize(train.toCity) === routeTo;

    return routeFromMatch && routeToMatch;
  }).length;
}

export async function fetchStationsData(fallbackStations = []) {
  try {
    await wait(SIMULATED_API_DELAY_MS);
    const data = await fetchJson("stations.json");
    return Array.isArray(data?.stations) ? data.stations : fallbackStations;
  } catch (error) {
    console.error("Error loading stations:", error);
    return fallbackStations;
  }
}

export async function fetchTrainClassesData(fallbackClasses = []) {
  try {
    await wait(SIMULATED_API_DELAY_MS);
    const data = await fetchJson("classes.json");
    return Array.isArray(data?.classes) ? data.classes : fallbackClasses;
  } catch (error) {
    console.error("Error loading classes:", error);
    return fallbackClasses;
  }
}

export async function fetchRoutesData(fallbackRoutes = []) {
  try {
    await wait(SIMULATED_API_DELAY_MS);
    const data = await fetchJson("routes.json");
    return Array.isArray(data?.routes) ? data.routes : fallbackRoutes;
  } catch (error) {
    console.error("Error loading routes:", error);
    return fallbackRoutes;
  }
}

export async function fetchTrainsData(fallbackTrains = []) {
  try {
    await wait(SIMULATED_API_DELAY_MS);
    const data = await fetchJson("trains.json");
    return Array.isArray(data?.trains) ? data.trains : fallbackTrains;
  } catch (error) {
    console.error("Error loading trains:", error);
    return fallbackTrains;
  }
}

export async function fetchTrainByNumber(trainNumber, fallbackTrains = []) {
  const trains = await fetchTrainsData(fallbackTrains);
  const target = normalize(trainNumber);

  if (!target) {
    return null;
  }

  return trains.find((train) => normalize(train.number) === target) || null;
}

export async function fetchSeatInventory(trainNumber, coachCode = "A1") {
  await wait(SIMULATED_API_DELAY_MS);

  const rows = buildSeatRows(21).map((row) => ({
    left: row.left.map((seatNumber) => ({
      number: seatNumber,
      status: buildSeatStatus(trainNumber, coachCode, seatNumber),
    })),
    right: row.right.map((seatNumber) => ({
      number: seatNumber,
      status: buildSeatStatus(trainNumber, coachCode, seatNumber),
    })),
  }));

  return {
    coachCode,
    rows,
  };
}

export async function fetchPopularRoutesWithCounts(fallbackRoutes = []) {
  const [routes, trains] = await Promise.all([
    fetchRoutesData(fallbackRoutes),
    fetchTrainsData([]),
  ]);

  if (!Array.isArray(trains) || trains.length === 0) {
    return routes;
  }

  return routes.map((route) => ({
    ...route,
    count: getRouteCountFromTrains(route, trains),
  }));
}
