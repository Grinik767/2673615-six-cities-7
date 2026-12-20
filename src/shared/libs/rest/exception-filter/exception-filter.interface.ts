import {NextFunction, Request, Response} from 'express';

export interface ExceptionFilter {
  handle(error: unknown, req: Request, res: Response, next: NextFunction): void;
}
