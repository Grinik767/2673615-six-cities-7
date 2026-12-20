import {injectable} from 'inversify';
import {Logger as PinoInstance, pino} from 'pino';
import {Logger} from './logger.interface.js';

const LOG_PATH = 'logs/application.log';

@injectable()
export class PinoLogger implements Logger {
  private readonly output: PinoInstance = pino({}, pino.multistream([
    {stream: process.stdout},
    {stream: pino.destination({dest: LOG_PATH, mkdir: true, sync: true})},
  ]));

  public info(message: string, ...args: unknown[]): void {
    this.output.info(message, ...args);
  }

  public warn(message: string, ...args: unknown[]): void {
    this.output.warn(message, ...args);
  }

  public error(message: string, error: Error, ...args: unknown[]): void {
    this.output.error(error, message, ...args);
  }

  public debug(message: string, ...args: unknown[]): void {
    this.output.debug(message, ...args);
  }
}
