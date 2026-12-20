import chalk from 'chalk';
import {randomBytes} from 'node:crypto';
import {LineProcessedCallback, TSVFileReader} from '../../shared/libs/file-reader/index.js';
import {parseOffer} from '../../shared/libs/file-reader/offer-parser.js';
import {getErrorMessage, getMongoURI} from '../../shared/helpers/index.js';
import {IMPORT_SCHEMA} from '../../shared/libs/config/rest.schema.js';
import {loadEnvironment} from '../../shared/libs/config/load-environment.js';
import {Command} from './command.interface.js';
import {MongoDatabaseClient} from '../../shared/libs/database-client/index.js';
import {PinoLogger} from '../../shared/libs/logger/index.js';
import {DefaultUserService, initializeUsers} from '../../shared/modules/user/index.js';
import {UserModel} from '../../shared/modules/user/user.model.js';
import {DefaultOfferService, OfferModel} from '../../shared/modules/offer/index.js';
import {CommentModel} from '../../shared/modules/comment/index.js';
import {DEFAULT_USER_NAME, DEFAULT_USER_TYPE, IMPORT_PASSWORD_BYTES} from './command.constant.js';

export class ImportCommand implements Command {
  private readonly logger = new PinoLogger();
  private readonly databaseClient = new MongoDatabaseClient(this.logger);
  private readonly userService = new DefaultUserService(this.logger, UserModel, OfferModel);
  private readonly offerService = new DefaultOfferService(this.logger, OfferModel, CommentModel, UserModel);

  public readonly name = '--import';

  private async onLine(salt: string, line: string, _lineNumber: number, done: LineProcessedCallback): Promise<void> {
    try {
      const {isFavorite, author, ...offer} = parseOffer(line);
      const user = await this.userService.findOrCreate({
        name: DEFAULT_USER_NAME,
        email: author,
        password: randomBytes(IMPORT_PASSWORD_BYTES).toString('hex'),
        type: DEFAULT_USER_TYPE,
      }, salt);
      await this.offerService.create({...offer, author: user.id}, isFavorite);
      done();
    } catch (error) {
      done(new Error(getErrorMessage(error)));
    }
  }

  private static onComplete(count: number): void {
    console.log(chalk.green(`Импортировано предложений: ${count}`));
  }

  public async execute(...parameters: string[]): Promise<void> {
    const [filename] = parameters;
    if (parameters.length !== 1 || !filename?.trim()) {
      throw new Error('Укажите TSV-файл: --import <filepath>');
    }
    const settings = loadEnvironment(IMPORT_SCHEMA);
    const uri = getMongoURI(
      settings.DB_USER, settings.DB_PASSWORD, settings.DB_HOST, settings.DB_PORT, settings.DB_NAME
    );
    const fileReader = new TSVFileReader(filename);
    fileReader.on('line', this.onLine.bind(this, settings.SALT));
    fileReader.on('end', ImportCommand.onComplete);
    try {
      await this.databaseClient.connect(uri);
      await Promise.all([initializeUsers(), OfferModel.init()]);
      await fileReader.read();
    } finally {
      await this.databaseClient.disconnect();
    }
  }
}
