const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// Only expose safe fields; the password hash is never sent.
const toUserDto = (user) => ({ id: user._id, name: user.name, email: user.email });

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, password }); // duplicate email -> 409 via errorHandler
  res.status(201).json({
    success: true,
    data: { token: signToken(user._id), user: toUserDto(user) },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for "no such user" and "wrong password" so attackers can't discover which emails exist.
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({
    success: true,
    data: { token: signToken(user._id), user: toUserDto(user) },
  });
});

// GET /api/auth/me (protected)
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: toUserDto(req.user) } });
});

module.exports = { register, login, me };