/**
 * Seed script - safe to run any number of times (never creates duplicates).
 *
 *   npm run seed
 *
 * 1. Creates (or repairs) the permanent Admin account from ADMIN_USERNAME / ADMIN_EMAIL /
 *    ADMIN_PASSWORD in backend/.env (the password is never stored in the code)
 * 2. Adds the default service categories that are missing
 * 3. Recalculates every worker's rating from their reviews
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const WorkerProfile = require('../models/WorkerProfile');
const Review = require('../models/Review');
const { escapeRegex } = require('../utils/userResponse');
const { recalculateWorkerRating } = require('../controllers/reviewController');

const ADMIN = {
  name: 'Admin',
  username: process.env.ADMIN_USERNAME || 'Admin',
  email: process.env.ADMIN_EMAIL || 'admin@sahaay.com',
  password: process.env.ADMIN_PASSWORD,
  phone: '0000000000',
};

const DEFAULT_CATEGORIES = [
  ['Electrician', 'Wiring, switches, fans, lights and electrical repairs'],
  ['Plumber', 'Taps, pipes, leakage, bathroom and kitchen fittings'],
  ['Cleaner', 'Home, kitchen, bathroom and deep cleaning'],
  ['Carpenter', 'Furniture repair, doors, windows and woodwork'],
  ['Painter', 'Interior and exterior painting, touch-ups'],
  ['Cook', 'Daily meals, party cooking and tiffin'],
  ['Maid', 'Daily household chores, utensils and laundry'],
  ['Babysitter', 'Child care at home'],
  ['Elder Care', 'Caretaker and attendant for senior citizens'],
  ['Driver', 'Personal or family driver'],
  ['Gardener', 'Lawn, plants and garden maintenance'],
  ['AC / Appliance Repair', 'AC, fridge, washing machine and appliance service'],
  ['Pest Control', 'Cockroach, termite, mosquito and rodent control'],
];

const seedAdmin = async () => {
  const hashedPassword = await bcrypt.hash(ADMIN.password, await bcrypt.genSalt(10));

  let admin = await User.findOne({
    $or: [
      { username: { $regex: `^${escapeRegex(ADMIN.username)}$`, $options: 'i' } },
      { email: ADMIN.email.toLowerCase() },
    ],
  });

  if (admin) {
    admin.username = ADMIN.username;
    admin.email = ADMIN.email;
    admin.role = 'admin';
    admin.isBlocked = false;
    admin.password = hashedPassword;
    await admin.save();
    console.log(`✔ Admin account updated   (username: ${ADMIN.username}, email: ${ADMIN.email})`);
  } else {
    admin = await User.create({ ...ADMIN, password: hashedPassword, role: 'admin' });
    console.log(`✔ Admin account created   (username: ${ADMIN.username}, email: ${ADMIN.email})`);
  }
};

const seedCategories = async () => {
  let added = 0;
  for (const [name, description] of DEFAULT_CATEGORIES) {
    const exists = await Category.findOne({
      name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
    });
    if (!exists) {
      await Category.create({ name, description });
      added += 1;
    }
  }
  console.log(`✔ Categories: ${added} added, ${DEFAULT_CATEGORIES.length - added} already present`);
};

const fixRatings = async () => {
  // Older reviews were saved without workerProfile - fill it in
  const reviews = await Review.find({ workerProfile: { $exists: false } });
  for (const review of reviews) {
    const profile = await WorkerProfile.findOne({ user: review.worker }).select('_id');
    if (profile) {
      review.workerProfile = profile._id;
      await review.save();
    }
  }

  const profiles = await WorkerProfile.find().select('user');
  for (const p of profiles) {
    await recalculateWorkerRating(p.user);
  }
  console.log(`✔ Ratings recalculated for ${profiles.length} worker profile(s)`);
};

(async () => {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing in backend/.env');
    process.exit(1);
  }
  if (!ADMIN.password) {
    console.error('ADMIN_PASSWORD is missing in backend/.env');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  await User.createIndexes(); // creates the unique (sparse) username index if missing
  await seedAdmin();
  await seedCategories();
  await fixRatings();
  await mongoose.disconnect();
  console.log('Done.');
})().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
