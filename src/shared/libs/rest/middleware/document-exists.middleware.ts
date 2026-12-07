import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from '../errors/index.js';
import {Middleware} from './middleware.interface.js';

interface DocumentExists {
  exists(id: string): Promise<boolean>;
}

export class DocumentExistsMiddleware implements Middleware {
  constructor(
    private readonly service: DocumentExists,
    private readonly entityName: string,
    private readonly paramName: string,
  ) {}

  public async execute({params}: Request, _res: Response, next: NextFunction): Promise<void> {
    if (!await this.service.exists(params[this.paramName])) {
      throw new HttpError(StatusCodes.NOT_FOUND, `${this.entityName} not found`, 'DocumentExistsMiddleware');
    }
    next();
  }
}
