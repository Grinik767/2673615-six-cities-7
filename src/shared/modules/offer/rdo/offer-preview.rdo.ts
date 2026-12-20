import {Expose, Transform, Type} from 'class-transformer';
import {City, Coordinates, HousingType} from '../../../types/index.js';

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
  @Type(() => CoordinatesRdo)
  public coordinates!: CoordinatesRdo;

  @Expose()
  public previewImage!: string;

  @Expose()
  public isPremium!: boolean;

  @Expose()
  @Transform(({value}) => value === 0 || value === undefined ? 1 : value)
  public rating!: number;

  @Expose()
  public commentCount!: number;
}
