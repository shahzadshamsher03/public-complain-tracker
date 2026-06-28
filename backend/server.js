require('./config/env');
const path = require('path');
const http = require('http');
const express = require('express');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const { port, nodeEnv } = require('./config/env');
const { initSocket } = require('./config/socket');
const { applySecurityMiddleware } = require('./middlewares/securityMiddleware');
const { errorHandler, notFound } = require('./middlewares/errorMiddleware');
const routes = require('./routes');

const app = express();
const server = http.createServer(app);

connectDB();
initSocket(server);

const { verifyCloudinaryConnection } = require('./config/cloudinary');
verifyCloudinaryConnection().then((result) => {
  if (result.ok) {
    console.log(`Cloudinary: ${result.message}`);
  } else {
    console.warn(`Cloudinary warning: ${result.message}`);
  }
});

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

applySecurityMiddleware(app);

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api', routes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Public Complaint Tracker API',
    docs: '/api/health',
  });
});

app.use(notFound);
app.use(errorHandler);

server.listen(port, () => {
  console.log(`Server running in ${nodeEnv} mode on port ${port}`);
});

module.exports = app;
