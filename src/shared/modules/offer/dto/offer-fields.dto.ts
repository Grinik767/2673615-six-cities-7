import {Transform, Type} from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsDateString, IsDefined,
  IsIn, IsInt, IsNumber, IsObject, IsString, Length, Matches, Max, Min, ValidateBy, ValidateNested,
  ValidationOptions,
} from 'class-validator';
import {AMENITIES, Amenity, CITIES, City, Coordinates, HOUSING_TYPES, HousingType} from '../../../types/index.js';

const URI_CHARACTERS = /^(?:[a-z\d_.~:/?#[\]@!$&'()*+,;=-]|%[a-f\d]{2})+$/i;

function IsUri(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy({
    name: 'isUri',
    validator: {
      validate(value: unknown): boolean {
        if (typeof value !== 'string' || !URI_CHARACTERS.test(value) || /\s/.test(value)) {
          return false;
        }
        try {
          new URL(value);
          return true;
        } catch {
          return false;
        }
      },
    },
  }, options);
}

class CoordinatesDto implements Coordinates {
  @IsDefined()
  @IsNumber()
  @Min(-90)
  @Max(90)
  public latitude!: number;

  @IsDefined()
  @IsNumber()
  @Min(-180)
  @Max(180)
  public longitude!: number;
}

export class OfferFieldsDto {
  @IsString()
  @Length(10, 100)
  public title?: string;

  @IsString()
  @Length(20, 1024)
  public description?: string;

  @Transform(({value}) => typeof value === 'string' ? value.toUpperCase() : value)
  @IsDateString({strict: true, strictSeparator: true})
  @Matches(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i)
  public publicationDate?: Date | string;

  @IsIn(CITIES)
  public city?: City;

  @IsUri()
  public previewImage?: string;

  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @IsUri({each: true})
  public images?: string[];

  @IsBoolean()
  public isPremium?: boolean;

  @ValidateBy({
    name: 'isRoundedRating',
    validator: {
      validate: (value: unknown) => typeof value === 'number' && Number.isInteger(value * 10),
    },
  })
  @Min(1)
  @Max(5)
  public rating?: number;

  @IsIn(HOUSING_TYPES)
  public housingType?: HousingType;

  @IsInt()
  @Min(1)
  @Max(8)
  public rooms?: number;

  @IsInt()
  @Min(1)
  @Max(10)
  public guests?: number;

  @IsNumber()
  @Min(100)
  @Max(100000)
  public price?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(AMENITIES, {each: true})
  public amenities?: Amenity[];

  @IsObject()
  @ValidateNested()
  @Type(() => CoordinatesDto)
  public coordinates?: Coordinates;
}
