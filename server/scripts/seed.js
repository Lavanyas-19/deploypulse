// Creates a demo account with realistic deployment history.
// Run with: npm run seed   (safe to re-run: it resets the demo account's data)
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Deployment = require('../src/models/Deployment');

const DEMO = { name: 'Demo User', email: 'demo@deploypulse.dev', password: 'demo12345' };
const DAYS = 90;
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// Seeded random numbers, so every run produces the same data.
const mulberry32 = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rand = mulberry32(42);
const between = (min, max) => min + rand() * (max - min);
const chance = (p) => rand() < p;

const PROFILES = [
  {
    name: 'checkout-api',
    description: 'Customer checkout and cart service',
    repoUrl: 'https://github.com/example/checkout-api',
    deploysPerDay: 1.4, leadHours: [1, 20], failRate: 0.04, restoreMin: [10, 50],
  },
  {
    name: 'billing-service',
    description: 'Invoices and payment reconciliation',
    repoUrl: 'https://github.com/example/billing-service',
    deploysPerDay: 0.5, leadHours: [12, 96], failRate: 0.12, restoreMin: [40, 300],
  },
  {
    name: 'legacy-admin',
    description: 'Internal admin portal (older codebase)',
    repoUrl: 'https://github.com/example/legacy-admin',
    deploysPerDay: 0.12, leadHours: [72, 400], failRate: 0.2, restoreMin: [240, 2000],
  },
];

const buildDeployments = (owner, service, profile) => {
  const now = Date.now();
  const docs = [];
  let patch = 0;

  for (let d = DAYS; d >= 0; d -= 1) {
    const dayStart = new Date(now - d * DAY);
    dayStart.setUTCHours(0, 0, 0, 0);
    const weekday = dayStart.getUTCDay();
    const rate = profile.deploysPerDay * (weekday === 0 || weekday === 6 ? 0.3 : 1); // fewer on weekends
    let count = Math.floor(rate) + (chance(rate - Math.floor(rate)) ? 1 : 0);

    while (count > 0) {
      count -= 1;
      const deployedAt = new Date(dayStart.getTime() + between(9, 18) * HOUR);
      if (deployedAt.getTime() > now - 5 * MIN) continue; // never in the future

      patch += 1;
      const version = `v1.${Math.floor(patch / 10)}.${patch % 10}`;
      const commitTime = new Date(deployedAt.getTime() - between(...profile.leadHours) * HOUR);

      // Most releases are tested in staging first: always after the commit, before production.
      if (chance(0.7)) {
        const stagedAt = commitTime.getTime() + (deployedAt.getTime() - commitTime.getTime()) * between(0.3, 0.8);
        docs.push({
          owner, service, environment: 'staging', version, status: 'success',
          commitTime, deployedAt: new Date(stagedAt),
        });
      }

      const failed = chance(profile.failRate);
      const doc = {
        owner, service, environment: 'production', version, commitTime, deployedAt,
        status: failed ? (chance(0.6) ? 'rolled_back' : 'failed') : 'success',
      };
      if (failed) {
        doc.notes = doc.status === 'rolled_back' ? 'Rolled back after error spike' : 'Deployment failed health checks';
        if (chance(0.85)) {
          const restoredAt = new Date(deployedAt.getTime() + between(...profile.restoreMin) * MIN);
          if (restoredAt.getTime() < now) doc.restoredAt = restoredAt; // some failures stay unrestored
        }
      }
      docs.push(doc);
    }
  }
  return docs;
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  // Reset the demo account so the script can be re-run safely.
  const existing = await User.findOne({ email: DEMO.email });
  if (existing) {
    await Deployment.deleteMany({ owner: existing._id });
    await Service.deleteMany({ owner: existing._id });
    await existing.deleteOne();
  }

  const user = await User.create(DEMO);

  for (const profile of PROFILES) {
    const { name, description, repoUrl } = profile;
    const service = await Service.create({ owner: user._id, name, description, repoUrl });
    const docs = buildDeployments(user._id, service._id, profile);
    await Deployment.insertMany(docs); // runs the model validation hooks too
    const prod = docs.filter((x) => x.environment === 'production');
    const bad = prod.filter((x) => x.status !== 'success').length;
    console.log(`${name}: ${docs.length} deployments (${prod.length} production, ${bad} failed or rolled back)`);
  }

  console.log(`\nDemo login -> email: ${DEMO.email}  password: ${DEMO.password}`);
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});