import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {DocumentExists} from '../../../types/document-exists.interface.js';
import {HttpError} from '../errors/index.js';
import {Middleware} from './middleware.interface.js';

interface DocumentExistsOptions {
  source?: 'params' | 'body';
  statusCode?: StatusCodes;
}

export class DocumentExistsMiddleware implements Middleware {
  constructor(
    private readonly service: DocumentExists,
    private readonly entityName: string,
    private readonly fieldName: string,
    private readonly options: DocumentExistsOptions = {},
  ) {}

  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const {source = 'params', statusCode = StatusCodes.NOT_FOUND} = this.options;
    const id: string = req[source][this.fieldName];
    if (!await this.service.exists(id)) {
      throw new HttpError(statusCode, `${this.entityName} not found`, 'DocumentExistsMiddleware');
    }
    next();
  }
}
