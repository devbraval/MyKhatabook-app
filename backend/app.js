import express from 'express';

import { isDatabaseConnected } from './config/db.js';
import authRoutes from './routes/authRoute.js';
import cashbookRoutes from './routes/cashbookRoute.js';
import partyRoutes from './routes/partyRoute.js';
import reportRoutes from './routes/reportRoute.js';
import transactionRoutes from './routes/transactionRoute.js';
import { errorResponse, successResponse } from './utils/responseHandler.js';

const app = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header(
    'Access-Control-Allow-Methods',
    'GET, POST, PATCH, PUT, DELETE, OPTIONS'
  );
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

app.get('/api/health', (_req, res) => {
  return successResponse(res, 200, 'Khatabook API is running', {
    storage: isDatabaseConnected() ? 'mongodb' : 'file-fallback',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/parties', partyRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/cashbook', cashbookRoutes);
app.use('/api/reports', reportRoutes);

app.use((_req, res) => {
  return errorResponse(res, 404, 'Route not found');
});

app.use((err, _req, res, _next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  if (statusCode >= 500) {
    console.error(err);
  }
  return errorResponse(res, statusCode, message);
});

export default app;
