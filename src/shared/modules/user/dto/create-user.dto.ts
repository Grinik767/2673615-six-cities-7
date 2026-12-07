import {IsEmail, IsIn, IsString, Length} from 'class-validator';
import {User} from '../../../types/index.js';

export class CreateUserDto implements User {
  @IsString()
  @Length(1, 15)
  public name!: string;

  @IsEmail()
  public email!: string;

  public avatar?: string;

  @IsString()
  @Length(6, 12)
  public password!: string;

  @IsIn(['regular', 'pro'])
  public type!: User['type'];
}
