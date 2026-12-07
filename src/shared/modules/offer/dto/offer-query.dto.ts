import {Transform} from 'class-transformer';
import {IsIn, IsInt, Max, Min, ValidateIf} from 'class-validator';
import {CITIES, City} from '../../../types/index.js';

export class OfferQueryDto {
  @Transform(({value}) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value)
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  public limit?: number;
}

export class PremiumOfferQueryDto {
  @IsIn(CITIES)
  public city!: City;
}
