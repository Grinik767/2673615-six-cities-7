import {Expose, Type} from 'class-transformer';
import {Amenity} from '../../../types/index.js';
import {UserRdo} from '../../user/rdo/user.rdo.js';
import {OfferPreviewRdo} from './offer-preview.rdo.js';

export class OfferRdo extends OfferPreviewRdo {
  @Expose()
  public description!: string;

  @Expose()
  public images!: string[];

  @Expose()
  public rooms!: number;

  @Expose()
  public guests!: number;

  @Expose()
  public amenities!: Amenity[];

  @Expose()
  @Type(() => UserRdo)
  public author!: UserRdo;
}
