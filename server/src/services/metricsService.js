const mongoose = require('mongoose');
const Deployment = require('../models/Deployment');
const ApiError = require('../utils/ApiError');
const { getLevels } = require('./doraLevels');

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RANGE_DAYS = 30;
const MAX_RANGE_DAYS = 366;

// Turns query parameters into a MongoDB $match plus the date range.
// Defaults (see docs/DESIGN.md): production environment, last 30 days.
const resolveFilters = (query, ownerId) => {
  const to = query.to ? new Date(query.to) : new Date();
  const from = query.from ? new Date(query.from) : new Date(to.getTime() - DEFAULT_RANGE_DAYS * DAY_MS);
  if (from >= to) throw new ApiError(400, '"from" must be before "to"');

  const days = (to - from) / DAY_MS;
  if (days > MAX_RANGE_DAYS) throw new ApiError(400, `Date range cannot exceed ${MAX_RANGE_DAYS} days`);

  const environment = query.environment || 'production';
  const match = { owner: ownerId, environment, deployedAt: { $gte: from, $lte: to } };
  if (query.service) match.service = new mongoose.Types.ObjectId(String(query.service));

  return { match, from, to, days, environment, service: query.service || null };
};

// Aggregation expressions
const isSuccess = { $eq: ['$status', 'success'] };
const isFailure = { $ne: ['$status', 'success'] };
const hasValidLead = { $and: [isSuccess, { $gte: ['$deployedAt', '$commitTime'] }] }; // skip negative durations
const isRestored = { $and: [isFailure, { $eq: [{ $type: '$restoredAt' }, 'date'] }] };
const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });
const sumMs = (condition, ms) => ({ $sum: { $cond: [condition, ms, 0] } });

const accumulators = {
  total: { $sum: 1 },
  successful: count(isSuccess),
  failed: count(isFailure),
  leadTimeCount: count(hasValidLead),
  leadTimeSum: sumMs(hasValidLead, { $subtract: ['$deployedAt', '$commitTime'] }),
  restoredCount: count(isRestored),
  restoreSum: sumMs(isRestored, { $subtract: ['$restoredAt', '$deployedAt'] }),
};

const EMPTY = { total: 0, successful: 0, failed: 0, leadTimeCount: 0, leadTimeSum: 0, restoredCount: 0, restoreSum: 0 };

// Turns raw sums into the four DORA metrics. "No data" is null, never 0,
// so an empty period cannot look like top performance.
const toMetrics = (s = EMPTY, days) => ({
  counts: { total: s.total, successful: s.successful, failed: s.failed, restored: s.restoredCount },
  metrics: {
    deploymentFrequencyPerDay: days > 0 ? s.successful / days : null,
    leadTimeMs: s.leadTimeCount ? s.leadTimeSum / s.leadTimeCount : null,
    changeFailureRate: s.total ? (s.failed / s.total) * 100 : null,
    timeToRestoreMs: s.restoredCount ? s.restoreSum / s.restoredCount : null,
  },
});

const getSummary = async (filters) => {
  const [stats] = await Deployment.aggregate([{ $match: filters.match }, { $group: { _id: null, ...accumulators } }]);
  const { counts, metrics } = toMetrics(stats, filters.days);

  return {
    range: { from: filters.from, to: filters.to, days: filters.days },
    filters: { environment: filters.environment, service: filters.service },
    counts,
    metrics,
    levels: getLevels(counts, metrics),
  };
};

const getTrends = async (filters, granularity) => {
  const unit = granularity === 'day' ? 'day' : 'week';
  const trunc = { date: '$deployedAt', unit };
  if (unit === 'week') trunc.startOfWeek = 'monday';

  const buckets = await Deployment.aggregate([
    { $match: filters.match },
    { $group: { _id: { $dateTrunc: trunc }, ...accumulators } },
    { $sort: { _id: 1 } },
  ]);

  const bucketDays = unit === 'day' ? 1 : 7;
  return {
    range: { from: filters.from, to: filters.to, days: filters.days },
    filters: { environment: filters.environment, service: filters.service },
    granularity: unit,
    points: buckets.map((b) => ({ periodStart: b._id, ...toMetrics(b, bucketDays) })),
  };
};

module.exports = { resolveFilters, getSummary, getTrends };