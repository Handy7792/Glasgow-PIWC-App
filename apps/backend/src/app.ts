import cors from 'cors';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import { StatusCodes } from 'http-status-codes';
import globalErrorHandler from './app/middlewares/globalErrorHandler';
import { churchContext } from './app/middlewares/churchContext';
import router from './routes';
import config from './config';

const app = express();

// In production Nginx sits in front of the app. Trust its one hop so req.ip is
// the real visitor IP (used by the auth rate limits), not 127.0.0.1.
if (config.node_env === 'production') {
  app.set('trust proxy', 1);
}

//security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));

//gzip compression
app.use(compression());

//body parser
const rawCors = config.cors_origin;
const allowedOrigins = Array.isArray(rawCors)
  ? rawCors
  : typeof rawCors === 'string' && rawCors.includes(',')
    ? rawCors.split(',').map((s) => s.trim())
    : [rawCors || '*'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      // If configured origin list includes '*' or matches the origin exactly
      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // In development mode, allow localhost and LAN IP ranges
      if (
        config.node_env !== 'production' &&
        (origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:') ||
          origin.startsWith('http://10.') ||
          origin.startsWith('http://192.168.'))
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

import path from 'path';
import fs from 'fs';

// Resolve uploads directory reliably whether executed from root or apps/backend
const uploadsDir = fs.existsSync(path.join(process.cwd(), 'uploads'))
  ? path.join(process.cwd(), 'uploads')
  : fs.existsSync(path.join(process.cwd(), 'apps', 'backend', 'uploads'))
    ? path.join(process.cwd(), 'apps', 'backend', 'uploads')
    : path.join(__dirname, '..', 'uploads');

//file retrieve
app.use(express.static(uploadsDir));
app.use('/image', express.static(uploadsDir));
app.use('/media', express.static(uploadsDir));
app.use('/file', express.static(uploadsDir));
app.use('/doc', express.static(uploadsDir));

//tenant context resolution (header x-church-id, query, or user church)
app.use(churchContext);

//router
app.use('/api/v1', router);

//live response
// Liveness check for the blue/green deploy and smoke test. No DB call, so it
// answers as soon as the HTTP server is up.
app.get('/health/live', (_req: Request, res: Response) => {
  res.status(StatusCodes.OK).json({
    status: 'ok',
    version: process.env.APP_VERSION || 'dev',
    uptime: Math.round(process.uptime()),
  });
});

app.get('/', (req: Request, res: Response) => {
  const date = new Date(Date.now());
  res.send(
    `<h1 style="text-align:center; color:#173616; font-family:Verdana;">Beep-beep! The server is alive and kicking.</h1>
    <p style="text-align:center; color:#173616; font-family:Verdana;">${date}</p>
    `
  );
});

//global error handle
app.use(globalErrorHandler);

//handle not found route;
app.use((req, res) => {
  res.status(StatusCodes.NOT_FOUND).json({
    success: false,
    message: 'Not found',
    errorMessages: [
      {
        path: req.originalUrl,
        message: "API DOESN'T EXIST",
      },
    ],
  });
});

export default app;
