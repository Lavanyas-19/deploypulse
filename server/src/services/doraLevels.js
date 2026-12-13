// Performance levels per metric. Thresholds follow the 2023 Accelerate State of DevOps
// clusters (Elite/High/Medium/Low). DORA re-derives its clusters every year, so verify
// these numbers against the latest report on dora.dev before relying on them.
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ORDER = ['low', 'medium', 'high', 'elite'];

const frequencyLevel = (perDay) => {
  if (perDay >= 1) return 'elite'; // on demand / daily or more
  if (perDay >= 1 / 7) return 'high'; // at least weekly
  if (perDay >= 1 / 30) return 'medium'; // at least monthly
  return 'low';
};

const leadTimeLevel = (ms) => {
  if (ms == null) return null;
  if (ms < DAY) return 'elite';
  if (ms < 7 * DAY) return 'high';
  if (ms < 30 * DAY) return 'medium';
  return 'low';
};

const failureRateLevel = (percent) => {
  if (percent == null) return null;
  if (percent <= 5) return 'elite';
  if (percent <= 10) return 'high';
  if (percent <= 15) return 'medium';
  return 'low';
};

const restoreLevel = (ms) => {
  if (ms == null) return null;
  if (ms < HOUR) return 'elite';
  if (ms < DAY) return 'high';
  if (ms < 7 * DAY) return 'medium';
  return 'low';
};

// Overall level = the weakest metric that has data, so one weak area is not hidden.
const getLevels = (counts, metrics) => {
  if (!counts.total) {
    return { deploymentFrequency: null, leadTime: null, changeFailureRate: null, timeToRestore: null, overall: null };
  }
  const levels = {
    deploymentFrequency: frequencyLevel(metrics.deploymentFrequencyPerDay),
    leadTime: leadTimeLevel(metrics.leadTimeMs),
    changeFailureRate: failureRateLevel(metrics.changeFailureRate),
    timeToRestore: restoreLevel(metrics.timeToRestoreMs),
  };
  const present = Object.values(levels).filter(Boolean);
  const overall = present.reduce((lowest, l) => (ORDER.indexOf(l) < ORDER.indexOf(lowest) ? l : lowest));
  return { ...levels, overall };
};

module.exports = { getLevels };