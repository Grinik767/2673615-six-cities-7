import {NextFunction, Request, Response} from 'express';
import {isMongoId} from 'class-validator';
import {StatusCodes} from 'http-status-codes';
import {Middleware} from './middleware.interface.js';
import {HttpError} from '../errors/index.js';

export class ValidateObjectIdMiddleware implements Middleware {
  constructor(private readonly parameterName: string) {}

  public execute({params}: Request, _res: Response, next: NextFunction): void {
    if (!isMongoId(params[this.parameterName])) {
      throw new HttpError(StatusCodes.BAD_REQUEST, `Invalid ObjectID in ${this.parameterName}`, 'ValidateObjectIdMiddleware');
    }
    next();
  }
}
