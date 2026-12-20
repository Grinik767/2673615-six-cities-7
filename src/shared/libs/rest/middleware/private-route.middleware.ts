import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {DocumentExists} from '../../../types/document-exists.interface.js';
import {HttpError} from '../errors/index.js';
import {Middleware} from './middleware.interface.js';

export class PrivateRouteMiddleware implements Middleware {
  constructor(private readonly users: DocumentExists) {}

  public async execute({tokenPayload}: Request, _res: Response, next: NextFunction): Promise<void> {
    if (!tokenPayload || !await this.users.exists(tokenPayload.id)) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Unauthorized', 'PrivateRouteMiddleware');
    }

    next();
  }
}
