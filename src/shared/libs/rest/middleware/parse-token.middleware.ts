import {NextFunction, Request, Response} from 'express';
import {createSecretKey} from 'node:crypto';
import {JWTVerifyResult, jwtVerify} from 'jose';
import {StatusCodes} from 'http-status-codes';
import {JWT_ALGORITHM} from '../../../modules/auth/auth.constant.js';
import {HttpError} from '../errors/index.js';
import {Middleware} from './middleware.interface.js';

export class ParseTokenMiddleware implements Middleware {
  private readonly secretKey: ReturnType<typeof createSecretKey>;

  constructor(jwtSecret: string) {
    this.secretKey = createSecretKey(jwtSecret, 'utf8');
  }

  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const authorization = req.headers.authorization;
    if (authorization === undefined) {
      next();
      return;
    }

    const token = /^Bearer (\S+)$/i.exec(authorization)?.[1];
    const verified = token ? await this.verify(token) : undefined;
    const id = verified ? verified.payload.id : undefined;
    if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Invalid token', 'ParseTokenMiddleware');
    }

    req.tokenPayload = {id};
    next();
  }

  private async verify(token: string): Promise<JWTVerifyResult | undefined> {
    try {
      return await jwtVerify(token, this.secretKey, {
        algorithms: [JWT_ALGORITHM],
        requiredClaims: ['exp'],
      });
    } catch {
      return undefined;
    }
  }
}
