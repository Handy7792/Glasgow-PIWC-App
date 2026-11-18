import { NextFunction, Request, Response } from 'express';
import config from '../../config';
import { jwtHelper } from '../../helpers/jwtHelper';
import { debug } from '../../shared/debug';
import { verifyApiKeyRequest } from './apiKeyAuth';

const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const xApiKeyHeader = req.headers['x-api-key'] as string;

    // 1. Try API key if present
    if (xApiKeyHeader || (authHeader && authHeader.startsWith('ApiKey '))) {
      try {
        const rawKey = xApiKeyHeader || authHeader?.split(' ')[1];
        if (rawKey) {
          await verifyApiKeyRequest(rawKey, req);
          return next();
        }
      } catch (err) {
        // Invalid API key, ignore and proceed as guest
      }
    }

    // 2. Try JWT token if present
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];

      try {
        const verifyUser = jwtHelper.verifyToken(
          token,
          config.jwt.jwt_secret as string
        );
        debug('optionalAuth', {
          path: req.originalUrl,
          role: verifyUser.role,
        });
        req.user = verifyUser;
      } catch (err) {
        // Token is invalid or expired, ignore and proceed as guest
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

export default optionalAuth;
