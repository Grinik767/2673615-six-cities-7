import {IsMongoId} from 'class-validator';
import {Amenity, City, Coordinates, HousingType} from '../../../types/index.js';
import {OfferFieldsDto} from './offer-fields.dto.js';

export class CreateOfferDto extends OfferFieldsDto {
  declare public title: string;
  declare public description: string;
  declare public publicationDate: Date | string;
  declare public city: City;
  declare public previewImage: string;
  declare public images: string[];
  declare public isPremium: boolean;
  declare public housingType: HousingType;
  declare public rooms: number;
  declare public guests: number;
  declare public price: number;
  declare public amenities: Amenity[];
  declare public coordinates: Coordinates;

  @IsMongoId()
  public author!: string;
}
