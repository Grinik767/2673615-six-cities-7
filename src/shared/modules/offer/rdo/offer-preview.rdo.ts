import {Expose, Transform, Type} from 'class-transformer';
import {City, Coordinates, HousingType} from '../../../types/index.js';
import {OFFER_LIMITS} from '../../../types/offer-limits.js';

class CoordinatesRdo implements Coordinates {
  @Expose()
  public latitude!: number;

  @Expose()
  public longitude!: number;
}

export class OfferPreviewRdo {
  @Expose()
  public id!: string;

  @Expose()
  public price!: number;

  @Expose()
  public title!: string;

  @Expose()
  public housingType!: HousingType;

  @Expose()
  @Transform(({value}) => value ?? false)
  public isFavorite!: boolean;

  @Expose()
  public publicationDate!: Date;

  @Expose()
  public city!: City;

  @Expose()
  public previewImage!: string;

  @Expose()
  public isPremium!: boolean;

  @Expose()
  @Transform(({value}) => value === 0 || value === undefined ? OFFER_LIMITS.rating.minimum : value)
  public rating!: number;

  @Expose()
  public commentCount!: number;
}

export class LocatedOfferPreviewRdo extends OfferPreviewRdo {
  @Expose()
  @Type(() => CoordinatesRdo)
  public coordinates!: CoordinatesRdo;
}
