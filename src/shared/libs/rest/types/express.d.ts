import {TokenPayload} from '../../../modules/auth/types/token-payload.type.js';

declare module 'express-serve-static-core' {
  interface Request {
    tokenPayload?: TokenPayload;
  }
}
