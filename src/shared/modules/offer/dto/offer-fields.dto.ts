import {Transform, Type} from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsDateString, IsDefined,
  IsIn, IsInt, IsNumber, IsObject, IsString, Length, Matches, Max, Min, ValidateBy, ValidateNested,
  ValidationOptions,
} from 'class-validator';
import {isUri} from '../../../helpers/uri.js';
import {AMENITIES, Amenity, CITIES, City, Coordinates, HOUSING_TYPES, HousingType} from '../../../types/index.js';
import {OFFER_LIMITS} from '../../../types/offer-limits.js';

function validateUri(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy({
    name: 'isUri',
    validator: {validate: isUri},
  }, options);
}

class CoordinatesDto implements Coordinates {
  @IsDefined()
  @IsNumber()
  @Min(OFFER_LIMITS.latitude.minimum)
  @Max(OFFER_LIMITS.latitude.maximum)
  public latitude!: number;

  @IsDefined()
  @IsNumber()
  @Min(OFFER_LIMITS.longitude.minimum)
  @Max(OFFER_LIMITS.longitude.maximum)
  public longitude!: number;
}

export class OfferFieldsDto {
  @IsString()
  @Length(OFFER_LIMITS.title.minimum, OFFER_LIMITS.title.maximum)
  public title?: string;

  @IsString()
  @Length(OFFER_LIMITS.description.minimum, OFFER_LIMITS.description.maximum)
  public description?: string;

  @Transform(({value}) => typeof value === 'string' ? value.toUpperCase() : value)
  @IsDateString({strict: true, strictSeparator: true})
  @Matches(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i)
  public publicationDate?: Date | string;

  @IsIn(CITIES)
  public city?: City;

  @validateUri()
  public previewImage?: string;

  @IsArray()
  @ArrayMinSize(OFFER_LIMITS.photos)
  @ArrayMaxSize(OFFER_LIMITS.photos)
  @validateUri({each: true})
  public images?: string[];

  @IsBoolean()
  public isPremium?: boolean;

  @ValidateBy({
    name: 'isRoundedRating',
    validator: {
      validate: (value: unknown) => typeof value === 'number' && Number.isInteger(value * OFFER_LIMITS.rating.scale),
    },
  })
  @Min(OFFER_LIMITS.rating.minimum)
  @Max(OFFER_LIMITS.rating.maximum)
  public rating?: number;

  @IsIn(HOUSING_TYPES)
  public housingType?: HousingType;

  @IsInt()
  @Min(OFFER_LIMITS.rooms.minimum)
  @Max(OFFER_LIMITS.rooms.maximum)
  public rooms?: number;

  @IsInt()
  @Min(OFFER_LIMITS.guests.minimum)
  @Max(OFFER_LIMITS.guests.maximum)
  public guests?: number;

  @IsNumber()
  @Min(OFFER_LIMITS.price.minimum)
  @Max(OFFER_LIMITS.price.maximum)
  public price?: number;

  @IsArray()
  @ArrayMinSize(OFFER_LIMITS.amenities.minimum)
  @ArrayUnique()
  @IsIn(AMENITIES, {each: true})
  public amenities?: Amenity[];

  @IsObject()
  @ValidateNested()
  @Type(() => CoordinatesDto)
  public coordinates?: Coordinates;
}
