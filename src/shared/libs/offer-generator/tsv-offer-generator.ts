import {generateRandomValue, getRandomItem, getRandomItems} from '../../helpers/index.js';
import {MockServerData} from '../../types/index.js';
import {OFFER_LIMITS} from '../../types/offer-limits.js';
import {OFFER_TSV} from '../file-reader/offer-tsv-format.js';
import {OfferGenerator} from './offer-generator.interface.js';

const WEEK_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

export class TSVOfferGenerator implements OfferGenerator {
  constructor(private readonly mockData: MockServerData) {}

  public generate(): string {
    const city = getRandomItem(this.mockData.cities);
    const publicationDate = new Date(Date.now() - generateRandomValue(0, WEEK_IN_MILLISECONDS));
    const {photos, rating, rooms, guests, price} = OFFER_LIMITS;

    return [
      getRandomItem(this.mockData.titles),
      getRandomItem(this.mockData.descriptions),
      publicationDate.toISOString(),
      city.name,
      getRandomItem(this.mockData.previewImages),
      Array.from({length: photos}, () => getRandomItem(this.mockData.images)),
      getRandomItem([true, false]),
      getRandomItem([true, false]),
      generateRandomValue(rating.minimum * rating.scale, rating.maximum * rating.scale) / rating.scale,
      getRandomItem(this.mockData.housingTypes),
      generateRandomValue(rooms.minimum, rooms.maximum),
      generateRandomValue(guests.minimum, guests.maximum),
      generateRandomValue(price.minimum, price.maximum),
      getRandomItems(this.mockData.amenities),
      getRandomItem(this.mockData.authorEmails),
      city.coordinates.latitude,
      city.coordinates.longitude,
    ].map((field) => JSON.stringify(field)).concat(OFFER_TSV.version).join(OFFER_TSV.separator);
  }
}
