import {inject, injectable} from 'inversify';
import {NextFunction, Request, Response} from 'express';
import {mongo} from 'mongoose';
import {StatusCodes} from 'http-status-codes';
import {rename, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {
  AuthenticatedRequest, BaseController, HttpError, HttpMethod, PrivateRouteMiddleware, UPLOAD_PATH, UploadFileMiddleware,
  ValidateDtoMiddleware,
} from '../../libs/rest/index.js';
import {Logger} from '../../libs/logger/index.js';
import {Config, RestSchema} from '../../libs/config/index.js';
import {Component} from '../../types/index.js';
import {fillDTO} from '../../helpers/index.js';
import {AuthService} from '../auth/auth-service.interface.js';
import {UserService} from './user-service.interface.js';
import {CreateUserRequest} from './create-user-request.type.js';
import {LoginUserRequest} from './login-user-request.type.js';
import {UserRdo} from './rdo/user.rdo.js';
import {LoggedUserRdo} from './rdo/logged-user.rdo.js';
import {CreateUserDto} from './dto/create-user.dto.js';
import {LoginUserDto} from './dto/login-user.dto.js';

@injectable()
export class UserController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.UserService) private readonly userService: UserService,
    @inject(Component.Config) private readonly config: Config<RestSchema>,
    @inject(Component.AuthService) private readonly authService: AuthService,
  ) {
    super(logger);
    const privateRoute = new PrivateRouteMiddleware(userService);
    this.addRoute({
      path: '/register',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        {execute: this.requireAnonymous.bind(this)},
        new UploadFileMiddleware(this.config.get('UPLOAD_DIRECTORY'), 'avatar', logger, {required: false}),
        new ValidateDtoMiddleware(CreateUserDto),
      ],
    });
    this.addRoute({
      path: '/login',
      method: HttpMethod.Post,
      handler: this.login,
      middlewares: [new ValidateDtoMiddleware(LoginUserDto)],
    });
    this.addRoute({path: '/login', method: HttpMethod.Get, handler: this.check, middlewares: [privateRoute]});
    this.addRoute({
      path: '/avatar',
      method: HttpMethod.Post,
      handler: this.uploadAvatar,
      middlewares: [
        privateRoute,
        new UploadFileMiddleware(this.config.get('UPLOAD_DIRECTORY'), 'avatar', logger),
      ],
    });
  }

  private async requireAnonymous({tokenPayload}: Request, _res: Response, next: NextFunction): Promise<void> {
    if (tokenPayload && await this.userService.exists(tokenPayload.id)) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Registration is only available to anonymous clients', 'UserController');
    }

    next();
  }

  public async create({body, file}: CreateUserRequest, res: Response): Promise<void> {
    if (res.destroyed) {
      return;
    }

    try {
      const salt = this.config.get('SALT');
      const user = file
        ? await this.saveAvatar(file, (avatar) => this.userService.create({...body, avatar}, salt))
        : await this.userService.create(body, salt);
      BaseController.created(res, fillDTO(UserRdo, user.toObject({virtuals: true})));
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        throw new HttpError(StatusCodes.CONFLICT, 'User with this email already exists', 'UserController');
      }

      throw error;
    }
  }

  public async login({body}: LoginUserRequest, res: Response): Promise<void> {
    const user = await this.authService.verify(body);
    const token = await this.authService.authenticate(user);
    BaseController.ok(res, fillDTO(LoggedUserRdo, {...user.toObject({virtuals: true}), token}));
  }

  public async check({tokenPayload}: AuthenticatedRequest, res: Response): Promise<void> {
    const user = await this.userService.findById(tokenPayload.id);
    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Unauthorized', 'UserController');
    }

    BaseController.ok(res, fillDTO(UserRdo, user.toObject({virtuals: true})));
  }

  public async uploadAvatar({tokenPayload, file}: AuthenticatedRequest, res: Response): Promise<void> {
    if (!file) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Avatar is required', 'UserController');
    }

    if (res.destroyed) {
      return;
    }

    const user = await this.saveAvatar(file, async (avatar) =>
      this.requireDocument(await this.userService.updateById(tokenPayload.id, {avatar}), 'User')
    );
    BaseController.ok(res, fillDTO(UserRdo, user.toObject({virtuals: true})));
  }

  private async saveAvatar<T>(file: Express.Multer.File, saveUser: (avatar: string) => Promise<T>): Promise<T> {
    const avatarPath = join(file.destination, file.filename);
    await rename(file.path, avatarPath);
    try {
      return await saveUser(`${UPLOAD_PATH}/${file.filename}`);
    } catch (error) {
      try {
        await rm(avatarPath, {force: true});
      } catch (cleanupError) {
        this.logger.error('Failed to remove unused avatar', cleanupError instanceof Error ? cleanupError : new Error(String(cleanupError)));
      }
      throw error;
    }
  }
}
