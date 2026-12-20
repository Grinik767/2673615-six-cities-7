import {inject, injectable} from 'inversify';
import {Component} from '../../types/index.js';
import {Logger} from '../logger/index.js';
import {Config} from './config.interface.js';
import {configRestSchema, RestSchema} from './rest.schema.js';
import {loadEnvironment} from './load-environment.js';

@injectable()
export class RestConfig implements Config<RestSchema> {
  private readonly config: RestSchema;

  constructor(
    @inject(Component.Logger) private readonly logger: Logger
  ) {
    this.config = loadEnvironment(configRestSchema);
    this.logger.info('Environment configuration validated');
  }

  public get<T extends keyof RestSchema>(key: T): RestSchema[T] {
    return this.config[key];
  }
}
