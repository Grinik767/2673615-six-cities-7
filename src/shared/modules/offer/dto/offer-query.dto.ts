import {Transform} from 'class-transformer';
import {IsBoolean, IsIn, IsInt, Max, Min, ValidateIf} from 'class-validator';
import {CITIES, City} from '../../../types/index.js';
import {MAX_OFFER_COUNT} from '../offer.constant.js';

export class OfferPreviewQueryDto {
  @Transform(({value}) => value === 'true' || value === 'false' ? value === 'true' : value)
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  public includeCoordinates?: boolean;
}

export class OfferQueryDto extends OfferPreviewQueryDto {
  @Transform(({value}) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value)
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(MAX_OFFER_COUNT)
  public limit?: number;
}

export class PremiumOfferQueryDto extends OfferPreviewQueryDto {
  @IsIn(CITIES)
  public city!: City;
}
