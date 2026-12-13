require('dotenv').config();
const mongoose = require('mongoose');

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');
    return mongoose.disconnect();
  })
  .catch((err) => {
    console.error('Connection failed:', err.message);
    process.exit(1);
  });