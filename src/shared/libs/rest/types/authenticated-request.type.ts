import {Request} from 'express';
import {TokenPayload} from '../../../modules/auth/types/token-payload.type.js';

export type AuthenticatedRequest<T extends Request = Request> = T & {tokenPayload: TokenPayload};
