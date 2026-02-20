import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { env } from './config/env';

const app = express();

// Security headers
app.use(helmet());

// CORS – tighten origin in production via env
app.use(cors());

app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'Evaluo API' });
});

// Versioned API routes
app.use('/api/v1', routes);

// 404 handler – must come after routes
app.use(notFoundHandler);

// Centralised error handler – must be last
app.use(errorHandler);

export default app;
