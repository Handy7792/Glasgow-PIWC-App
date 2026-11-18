import { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import config from '../../config';
import ApiError from '../../errors/ApiError';
import { jwtHelper } from '../../helpers/jwtHelper';
import { debug } from '../../shared/debug';
import { verifyApiKeyRequest } from './apiKeyAuth';

const auth =
  (...roles: string[]) =>
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const authHeader = req.headers.authorization;
        const xApiKeyHeader = req.headers['x-api-key'] as string;

        // 1. Check for API Key in X-API-Key or Authorization: ApiKey <key>
        if (xApiKeyHeader || (authHeader && authHeader.startsWith('ApiKey '))) {
          const rawKey = xApiKeyHeader || authHeader?.split(' ')[1];
          if (rawKey) {
            await verifyApiKeyRequest(rawKey, req);
            return next();
          }
        }

        // 2. Check for standard JWT in Authorization: Bearer <token>
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.split(' ')[1];

          //verify token
          const verifyUser = jwtHelper.verifyToken(
            token,
            config.jwt.jwt_secret as string
          );
          debug('auth', {
            path: req.originalUrl,
            role: verifyUser.role,
          });
          //set user to header
          req.user = verifyUser;

          // If churchContext ran before token decode, ensure churchId is set now
          if (verifyUser.church && !req.churchId) {
            const rawChurch = verifyUser.church?._id || verifyUser.church;
            if (rawChurch) {
              req.churchId = new Types.ObjectId(rawChurch);
            }
          }

          //guard user
          if (roles.length) {
            const hasRole =
              roles.includes(verifyUser.role) ||
              (roles.includes('ADMIN') && verifyUser.role === 'CHURCH_ADMIN') ||
              (roles.includes('CHURCH_ADMIN') && verifyUser.role === 'ADMIN');
            if (!hasRole) {
              throw new ApiError(
                StatusCodes.FORBIDDEN,
                "You don't have permission to access this api"
              );
            }
          }

          return next();
        }

        // 3. Neither provided
        throw new ApiError(StatusCodes.UNAUTHORIZED, 'You are not authorized');
      } catch (error) {
        next(error);
      }
    };

export default auth;
