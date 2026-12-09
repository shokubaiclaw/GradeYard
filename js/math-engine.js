/**
 * GradeYard Engineering & Sensor Math Engine
 * Pure ES module implementing exact formulas from HA_LLC-GradeYard_WebMVP_Spec_v1.
 */

export const BUCKET_5GAL_HEIGHT_IN = 14.5;
export const BUCKET_5GAL_HEIGHT_FT = BUCKET_5GAL_HEIGHT_IN / 12; // 1.208333... ft
export const EARTH_RADIUS_FT = 20902231; // Mean Earth Radius in feet
export const DEFAULT_EMA_ALPHA = 0.15;

/**
 * Conical Stockpile Volume (cubic feet):
 * V = (pi * d^2 * h) / 12
 */
export function calcConeVolumeCuFt(diameterFt, heightFt) {
  const d = Math.max(0, Number(diameterFt) || 0);
  const h = Math.max(0, Number(heightFt) || 0);
  return (Math.PI * d * d * h) / 12;
}

/**
 * Frustum of a Cone (Truncated Stockpile) Volume (cubic feet):
 * V = (1/3) * pi * h * (R^2 + R*r + r^2)
 */
export function calcFrustumVolumeCuFt(dBottomFt, dTopFt, heightFt) {
  const R = Math.max(0, Number(dBottomFt) || 0) / 2;
  const r = Math.max(0, Number(dTopFt) || 0) / 2;
  const h = Math.max(0, Number(heightFt) || 0);
  return (Math.PI * h * (R * R + R * r + r * r)) / 3;
}

/**
 * Prism / Trench Run Volume (cubic feet):
 * V = L * ((W_top + W_bottom) / 2) * H_or_D
 */
export function calcPrismTrenchVolumeCuFt(lengthFt, wTopFt, wBottomFt, heightOrDepthFt) {
  const L = Math.max(0, Number(lengthFt) || 0);
  const wt = Math.max(0, Number(wTopFt) || 0);
  const wb = Math.max(0, Number(wBottomFt) || 0);
  const hd = Math.max(0, Number(heightOrDepthFt) || 0);
  return L * ((wt + wb) / 2) * hd;
}

/**
 * Complete Bulk Material Volume, Tonnage, Truckload & Cost calculation.
 */
export function calcMaterialEstimate({
  shapeType,
  dimensions = {},
  densityLbsYd3 = 2800,
  swellPct = 0,
  unitPrice = 0,
  priceUnit = 'ton',
  truckCapacityYd3 = 15
}) {
  let volumeCuFt = 0;

  switch (shapeType) {
    case 'cone':
      volumeCuFt = calcConeVolumeCuFt(dimensions.d, dimensions.h);
      break;
    case 'frustum':
      volumeCuFt = calcFrustumVolumeCuFt(
        dimensions.d_bottom,
        dimensions.d_top,
        dimensions.h
      );
      break;
    case 'prism':
      volumeCuFt = calcPrismTrenchVolumeCuFt(
        dimensions.l,
        dimensions.w_top,
        dimensions.w_bottom,
        dimensions.h
      );
      break;
    case 'trench':
      volumeCuFt = calcPrismTrenchVolumeCuFt(
        dimensions.l,
        dimensions.w_top,
        dimensions.w_bottom,
        dimensions.depth
      );
      break;
    default:
      volumeCuFt = 0;
  }

  const rawYd3 = volumeCuFt / 27;
  const factor = Number(swellPct) || 0;
  const adjYd3 = Math.max(0, rawYd3 * (1 + factor / 100));
  const density = Math.max(0, Number(densityLbsYd3) || 0);
  const tons = adjYd3 * (density / 2000);
  const cap = Math.max(1, Number(truckCapacityYd3) || 15);
  const truckloads = adjYd3 > 0 ? Math.ceil(adjYd3 / cap) : 0;
  const price = Math.max(0, Number(unitPrice) || 0);
  const costEst = priceUnit === 'yd3' ? adjYd3 * price : tons * price;

  return {
    volumeCuFt,
    rawYd3,
    adjYd3,
    tons,
    truckloads,
    costEst
  };
}

/**
 * Camera Visual Reference Calibration:
 * px_per_ft = sqrt((x2 - x1)^2 + (y2 - y1)^2) / L_ref
 */
export function calcCameraScalePxPerFt(x1, y1, x2, y2, refHeightFt = BUCKET_5GAL_HEIGHT_FT) {
  const dx = (Number(x2) || 0) - (Number(x1) || 0);
  const dy = (Number(y2) || 0) - (Number(y1) || 0);
  const ref = Number(refHeightFt) || BUCKET_5GAL_HEIGHT_FT;
  if (ref <= 0) return 0;
  return Math.sqrt(dx * dx + dy * dy) / ref;
}

/**
 * Target Dimension Calculation from Camera Overlay pixels:
 * D_ft = D_px / px_per_ft
 */
export function calcDimensionFtFromPx(distancePx, pxPerFt) {
  if (!pxPerFt || pxPerFt <= 0) return 0;
  return Math.abs(Number(distancePx) || 0) / pxPerFt;
}

/**
 * Exponential Moving Average (EMA) Sensor Smoothing:
 * theta_smooth[t] = alpha * theta_raw[t] + (1 - alpha) * theta_smooth[t-1]
 */
export function emaSmooth(rawDeg, prevSmoothDeg, alpha = DEFAULT_EMA_ALPHA) {
  if (prevSmoothDeg === null || prevSmoothDeg === undefined || Number.isNaN(prevSmoothDeg)) {
    return rawDeg;
  }
  return alpha * rawDeg + (1 - alpha) * prevSmoothDeg;
}

/**
 * Grade & Pitch Conversions from angle in degrees:
 * % Grade = tan(theta * pi / 180) * 100
 * Pitch (in/ft) = tan(theta * pi / 180) * 12
 */
export function angleToGradePct(deg) {
  const clamped = Math.max(-85, Math.min(85, Number(deg) || 0));
  return Math.tan((clamped * Math.PI) / 180) * 100;
}

export function angleToPitchInPerFt(deg) {
  const clamped = Math.max(-85, Math.min(85, Number(deg) || 0));
  return Math.tan((clamped * Math.PI) / 180) * 12;
}

/**
 * Format pitch in inches/foot to nearest 1/32 fractional inch (e.g. "7/32 in/ft").
 */
export function formatPitchFraction(inPerFt) {
  const sign = inPerFt < 0 ? '-' : '';
  const absVal = Math.abs(Number(inPerFt) || 0);
  const whole = Math.floor(absVal);
  let thirtySeconds = Math.round((absVal - whole) * 32);
  let finalWhole = whole;
  if (thirtySeconds === 32) {
    finalWhole += 1;
    thirtySeconds = 0;
  }
  if (thirtySeconds === 0) {
    return `${sign}${finalWhole} in/ft`;
  }
  // Reduce fraction
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(thirtySeconds, 32);
  const num = thirtySeconds / d;
  const den = 32 / d;
  if (finalWhole === 0) {
    return `${sign}${num}/${den} in/ft`;
  }
  return `${sign}${finalWhole}-${num}/${den} in/ft`;
}

/**
 * Total Elevation Drop (ft) = L_run * (|% Grade| / 100)
 */
export function calcElevationDropFt(runLengthFt, gradePct) {
  const L = Math.max(0, Number(runLengthFt) || 0);
  const g = Math.abs(Number(gradePct) || 0);
  return L * (g / 100);
}

/**
 * Dynamic Drainage Status Banding:
 * minPass (default 1.0%) to maxPass (default 2.0%) => PASS (optimal drainage)
 * > maxPass => CAUTION (excessive slope)
 * < minPass => FAIL (pooling risk)
 */
export function classifyGradeStatus(gradePct, minPass = 1.0, maxPass = 2.0) {
  const absGrade = Math.abs(Number(gradePct) || 0);
  if (absGrade < minPass) {
    return {
      status: 'FAIL',
      label: 'FAIL — POOLING RISK',
      detail: `Below ${minPass.toFixed(1)}% minimum drainage grade`
    };
  }
  if (absGrade > maxPass) {
    return {
      status: 'CAUTION',
      label: 'CAUTION — EXCESSIVE SLOPE',
      detail: `Exceeds ${maxPass.toFixed(1)}% target drainage band`
    };
  }
  return {
    status: 'PASS',
    label: 'PASS — OPTIMAL DRAINAGE',
    detail: `Within ${minPass.toFixed(1)}%–${maxPass.toFixed(1)}% drainage band`
  };
}

/**
 * Geodetic Surface Arc Distance via Haversine Formula (feet).
 */
export function haversineDistanceFt(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null
  ) {
    return 0;
  }
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_FT * c;
}

/**
 * Local tangent-plane East/North offset in feet from origin to target (for offline schematic plot).
 */
export function latLngOffsetFt(originLat, originLng, targetLat, targetLng) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(targetLat - originLat);
  const dLng = toRad(targetLng - originLng);
  const northFt = dLat * EARTH_RADIUS_FT;
  const eastFt = dLng * Math.cos(toRad(originLat)) * EARTH_RADIUS_FT;
  return { eastFt, northFt };
}
