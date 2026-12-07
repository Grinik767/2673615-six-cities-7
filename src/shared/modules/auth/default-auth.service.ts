import {DocumentType} from '@typegoose/typegoose';
import {inject, injectable} from 'inversify';
import {createSecretKey} from 'node:crypto';
import {SignJWT} from 'jose';
import {StatusCodes} from 'http-status-codes';
import {Component} from '../../types/index.js';
import {Config, RestSchema} from '../../libs/config/index.js';
import {HttpError} from '../../libs/rest/errors/index.js';
import {LoginUserDto} from '../user/dto/login-user.dto.js';
import {UserEntity} from '../user/user.entity.js';
import {UserService} from '../user/user-service.interface.js';
import {AuthService} from './auth-service.interface.js';
import {JWT_ALGORITHM, JWT_EXPIRED} from './auth.constant.js';
import {TokenPayload} from './types/token-payload.type.js';

@injectable()
export class DefaultAuthService implements AuthService {
  constructor(
    @inject(Component.UserService) private readonly userService: UserService,
    @inject(Component.Config) private readonly config: Config<RestSchema>,
  ) {}

  public async verify({email, password}: LoginUserDto): Promise<DocumentType<UserEntity>> {
    const user = await this.userService.findByEmail(email);
    if (!user || !user.verifyPassword(password, this.config.get('SALT'))) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Invalid email or password', 'DefaultAuthService');
    }

    return user;
  }

  public async authenticate(user: UserEntity): Promise<string> {
    const payload: TokenPayload = {id: user.id};
    return new SignJWT(payload)
      .setProtectedHeader({alg: JWT_ALGORITHM})
      .setIssuedAt()
      .setExpirationTime(JWT_EXPIRED)
      .sign(createSecretKey(this.config.get('JWT_SECRET'), 'utf8'));
  }
}
