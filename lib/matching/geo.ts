const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes Haversine distance in meters between two lat/lng points.
 */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

/**
 * Converts distance + named location agreement into a 0..1 proximity score.
 */
export function computeLocationScore(params: {
  lat1: number;
  lng1: number;
  name1: string;
  lat2: number;
  lng2: number;
  name2: string;
}): { score: number; distanceMeters: number; samePlace: boolean } {
  const distanceMeters = Math.round(
    haversineDistanceMeters(params.lat1, params.lng1, params.lat2, params.lng2)
  );
  const n1 = params.name1.trim().toLowerCase();
  const n2 = params.name2.trim().toLowerCase();
  const samePlace = Boolean(n1 && n2 && (n1 === n2 || n1.includes(n2) || n2.includes(n1)));

  let score: number;
  if (samePlace) {
    score = 1.0;
  } else if (distanceMeters <= 50) {
    score = 0.95;
  } else if (distanceMeters <= 150) {
    score = 0.82;
  } else if (distanceMeters <= 350) {
    score = 0.65;
  } else if (distanceMeters <= 800) {
    score = 0.42;
  } else if (distanceMeters <= 2000) {
    score = 0.2;
  } else {
    score = 0.05;
  }

  return { score, distanceMeters, samePlace };
}
