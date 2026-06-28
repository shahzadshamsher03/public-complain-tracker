require('../config/env');
const mongoose = require('mongoose');
const User = require('../models/User');
const { mongodbUri } = require('../config/env');
const { ROLES } = require('../utils/constants');

const emailRegex = /^\S+@\S+\.\S+$/;
const mobileRegex = /^[6-9]\d{9}$/;
const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;

const getAdminConfig = () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || 'System Administrator';
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase()
    || email?.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 30);
  const mobile = process.env.ADMIN_MOBILE?.trim();

  const errors = [];

  if (!email) errors.push('ADMIN_EMAIL is required in .env');
  else if (!emailRegex.test(email)) errors.push('ADMIN_EMAIL must be a valid email');

  if (!password) errors.push('ADMIN_PASSWORD is required in .env');
  else if (password.length < 8) errors.push('ADMIN_PASSWORD must be at least 8 characters');

  if (username && !usernameRegex.test(username)) {
    errors.push('ADMIN_USERNAME must be 3-30 characters (letters, numbers, underscores only)');
  }

  if (mobile && !mobileRegex.test(mobile)) {
    errors.push('ADMIN_MOBILE must be a valid 10-digit Indian mobile number');
  }

  return { email, password, fullName, username, mobile, errors };
};

const seedAdmin = async () => {
  const config = getAdminConfig();

  if (config.errors.length) {
    console.error('Admin seed configuration errors:');
    config.errors.forEach((err) => console.error(`  - ${err}`));
    process.exit(1);
  }

  await mongoose.connect(mongodbUri);

  let user = await User.findOne({ email: config.email });

  if (user) {
    user.role = ROLES.ADMIN;
    user.isVerified = true;
    user.isBlocked = false;
    user.activeAdmin = true;
    user.currentAdmin = true;
    user.password = config.password;
    await user.save();

    console.log('Existing user promoted to admin:');
    console.log(`  Email:    ${user.email}`);
    console.log(`  Username: ${user.username}`);
    console.log('  Password: updated from ADMIN_PASSWORD');
  } else {
    if (!config.mobile) {
      console.error('ADMIN_MOBILE is required in .env when creating a new admin user.');
      await mongoose.disconnect();
      process.exit(1);
    }

    const existingConflict = await User.findOne({
      $or: [{ username: config.username }, { mobile: config.mobile }],
    });

    if (existingConflict) {
      console.error(
        `Cannot create admin: ${existingConflict.email === config.email ? 'email' : existingConflict.username === config.username ? 'username' : 'mobile'} already in use.`
      );
      await mongoose.disconnect();
      process.exit(1);
    }

    user = await User.create({
      fullName: config.fullName,
      username: config.username,
      email: config.email,
      mobile: config.mobile,
      password: config.password,
      role: ROLES.ADMIN,
      isVerified: true,
      isBlocked: false,
      activeAdmin: true,
      currentAdmin: true,
    });

    console.log('Admin user created:');
    console.log(`  Name:     ${user.fullName}`);
    console.log(`  Email:    ${user.email}`);
    console.log(`  Username: ${user.username}`);
    console.log(`  Mobile:   ${user.mobile}`);
  }

  console.log('\nLogin at http://localhost:5173/login with ADMIN_EMAIL and ADMIN_PASSWORD.');
  await mongoose.disconnect();
  process.exit(0);
};

seedAdmin().catch(async (err) => {
  console.error(`Admin seed failed: ${err.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
