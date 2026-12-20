import {IsNumber, IsString, Length, Max, Min} from 'class-validator';
import {COMMENT_LIMITS} from '../comment.constant.js';

export class CreateCommentBodyDto {
  @IsString()
  @Length(COMMENT_LIMITS.text.minimum, COMMENT_LIMITS.text.maximum)
  public text!: string;

  @IsNumber()
  @Min(COMMENT_LIMITS.rating.minimum)
  @Max(COMMENT_LIMITS.rating.maximum)
  public rating!: number;
}

export type CreateCommentDto = CreateCommentBodyDto & {offerId: string; author: string};
