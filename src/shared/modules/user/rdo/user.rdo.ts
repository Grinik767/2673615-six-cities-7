import {Expose, Transform} from 'class-transformer';
import {User} from '../../../types/index.js';

export const DEFAULT_AVATAR_PATH = '/static/default-avatar.png';

export class UserRdo {
  @Expose()
  public id!: string;

  @Expose()
  public name!: string;

  @Expose()
  public email!: string;

  @Expose()
  @Transform(({value}) => value ?? DEFAULT_AVATAR_PATH)
  public avatar!: string;

  @Expose()
  public type!: User['type'];
}
