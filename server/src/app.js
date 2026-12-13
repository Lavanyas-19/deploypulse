const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const deploymentRoutes = require('./routes/deploymentRoutes');
const metricsRoutes = require('./routes/metricsRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());                     // security headers
app.use(cors());                       // allow the React frontend to call the API
app.use(morgan('dev'));                // request logging
app.use(express.json({ limit: '10kb' })); // parse JSON bodies, cap their size

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/deployments', deploymentRoutes);
app.use('/api/metrics', metricsRoutes);
app.use(notFound);     // must come after all routes
app.use(errorHandler); // must be last

module.exports = app;