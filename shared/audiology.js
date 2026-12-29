// Clinical rules shared by the browser and the server.
// The cut-offs below should be confirmed by the clinic's audiologist.
export const FREQS = [125, 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000];
export const SERIES = ['RAC', 'RBC', 'LAC', 'LBC'];
export const DB_MIN = -10;
export const DB_MAX = 120;

export const NORMAL_LIMIT = 25;
export const SEVERITY = [
  [25, 'Normal'], [40, 'Mild'], [55, 'Moderate'], [70, 'Moderately Severe'], [90, 'Severe'], [Infinity, 'Profound'],
];
const GAP_LIMIT = 10; // an air-bone gap above this is treated as significant
const SLOPE_LIMIT = 20; // high minus low frequencies, in dB

export const severity = (db) => (db == null ? null : SEVERITY.find(([max]) => db <= max)[1]);

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

// The average needs every listed frequency; otherwise it is null.
function averageOf(points = {}, freqs) {
  const found = freqs.map((f) => points[f]);
  if (found.some((p) => p?.v == null)) return { value: null, nr: false };
  return { value: mean(found.map((p) => p.v)), nr: found.some((p) => p.nr) };
}

function slope(points = {}) {
  const pick = (freqs) => freqs.map((f) => points[f]?.v).filter((v) => v != null);
  const low = pick([250, 500]);
  const high = pick([4000, 8000]);
  if (!low.length || !high.length) return '';
  const diff = mean(high) - mean(low);
  if (diff >= SLOPE_LIMIT) return 'Sloping';
  if (diff <= -SLOPE_LIMIT) return 'Rising';
  return '';
}

export function earSummary(thresholds = {}, ear) {
  const air = thresholds[`${ear}AC`] ?? {};
  const bone = thresholds[`${ear}BC`] ?? {};
  const ac = averageOf(air, [500, 1000, 2000]);
  const bc = averageOf(bone, [500, 1000, 2000]);
  const hf = averageOf(air, [1000, 2000, 4000]);
  const round = (v) => (v == null ? null : Math.round(v));
  const gap = ac.value != null && bc.value != null && !ac.nr && !bc.nr ? ac.value - bc.value : null;
  const result = {
    ac: round(ac.value), bc: round(bc.value), hf: round(hf.value), abg: round(gap),
    acNr: ac.nr, bcNr: bc.nr, hfNr: hf.nr, severity: severity(ac.value), text: null,
  };
  if (ac.value == null) return result;

  if (ac.value <= NORMAL_LIMIT) {
    const highLoss = [3000, 4000, 6000, 8000].some((f) => air[f]?.v > NORMAL_LIMIT);
    result.text = 'Hearing Within Normal Limits';
    if (highLoss) result.text += ' with High Frequency Loss';
    if (gap > GAP_LIMIT) result.text += ' with Air-Bone Gap';
    return result;
  }
  let type = '';
  if (gap != null) {
    if (gap <= GAP_LIMIT) type = 'Sensorineural';
    else type = bc.value <= NORMAL_LIMIT ? 'Conductive' : 'Mixed';
  }
  result.text = [result.severity, slope(air), type, 'Hearing Loss'].filter(Boolean).join(' ');
  return result;
}

export function suggestInterpretation(thresholds) {
  return [['R', 'Right ear'], ['L', 'Left ear']]
    .map(([ear, label]) => [label, earSummary(thresholds, ear)])
    .filter(([, s]) => s.text)
    .map(([label, s]) => `${label.padEnd(9)} : ${s.text} (PTA ${s.acNr ? 'at least ' : ''}${s.ac} dB HL)`)
    .join('\n');
}

export function resultLine(thresholds) {
  return ['R', 'L']
    .map((ear) => [ear, earSummary(thresholds, ear)])
    .filter(([, s]) => s.ac != null)
    .map(([ear, s]) => `${ear}: ${s.ac} dB, ${s.severity}`)
    .join('; ');
}

// Keeps only known series and frequencies with whole-number values in range.
export function cleanThresholds(input) {
  const out = {};
  for (const s of SERIES) {
    out[s] = {};
    for (const f of FREQS) {
      const p = input?.[s]?.[f];
      if (!p || p.v === '' || p.v == null) continue;
      const v = Number(p.v);
      if (!Number.isInteger(v) || v < DB_MIN || v > DB_MAX) continue;
      out[s][f] = { v, m: !!p.m, nr: !!p.nr };
    }
  }
  return out;
}
