import {IsEmail, IsIn, IsString, Length} from 'class-validator';
import {User} from '../../../types/index.js';

const USER_LIMITS = {
  name: {minimum: 1, maximum: 15},
  password: {minimum: 6, maximum: 12},
} as const;

export class CreateUserDto implements User {
  @IsString()
  @Length(USER_LIMITS.name.minimum, USER_LIMITS.name.maximum)
  public name!: string;

  @IsEmail()
  public email!: string;

  public avatar?: string;

  @IsString()
  @Length(USER_LIMITS.password.minimum, USER_LIMITS.password.maximum)
  public password!: string;

  @IsIn(['regular', 'pro'])
  public type!: User['type'];
}
