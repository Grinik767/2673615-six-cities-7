import {NextFunction, Request, Response} from 'express';
import {ClassConstructor, plainToInstance} from 'class-transformer';
import {validate} from 'class-validator';
import {StatusCodes} from 'http-status-codes';
import {Middleware} from './middleware.interface.js';
import {HttpError} from '../errors/index.js';

type ValidationOptions = {
  source?: 'body' | 'query';
  partial?: boolean;
};

export class ValidateDtoMiddleware implements Middleware {
  constructor(
    private readonly dto: ClassConstructor<object>,
    private readonly options: ValidationOptions = {},
  ) {}

  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const {source = 'body', partial = false} = this.options;
    const input: unknown = req[source];
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, `Invalid request ${source}`, 'ValidateDtoMiddleware');
    }

    const dto = plainToInstance(this.dto, input);
    const errors = await validate(dto, {whitelist: true, skipUndefinedProperties: partial});
    if (errors.length || (partial && !Object.keys(dto).length)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, `Invalid request ${source}`, 'ValidateDtoMiddleware');
    }

    req[source] = dto;
    next();
  }
}
