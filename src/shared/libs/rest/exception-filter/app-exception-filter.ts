import {inject, injectable} from 'inversify';
import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {Logger} from '../../logger/index.js';
import {Component} from '../../../types/index.js';
import {createErrorObject} from '../../../helpers/index.js';
import {HttpError} from '../errors/index.js';
import {ExceptionFilter} from './exception-filter.interface.js';

@injectable()
export class AppExceptionFilter implements ExceptionFilter {
  constructor(@inject(Component.Logger) private readonly logger: Logger) {}

  public handle(error: unknown, req: Request, res: Response, next: NextFunction): void {
    const {statusCode, message} = AppExceptionFilter.describe(error);
    const logMessage = `Request failed: ${req.method} HTTP ${statusCode}`;
    if (statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
      this.logger.warn(logMessage);
    } else {
      this.logger.error(logMessage, new Error('Internal server error'));
    }

    if (res.headersSent) {
      next(new Error('Request failed after headers were sent'));
      return;
    }

    res.status(statusCode).json(createErrorObject(message));
  }

  private static describe(error: unknown): {statusCode: number; message: string} {
    if (error instanceof HttpError) {
      return {statusCode: error.httpStatusCode, message: error.message};
    }

    // The parser error can contain the request body and a message quoting its contents.
    if (typeof error === 'object' && error !== null && 'status' in error &&
      typeof error.status === 'number' && Number.isInteger(error.status) &&
      error.status >= StatusCodes.BAD_REQUEST && error.status < StatusCodes.INTERNAL_SERVER_ERROR) {
      return {statusCode: error.status, message: 'Invalid request body'};
    }
    return {statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal server error'};
  }
}
