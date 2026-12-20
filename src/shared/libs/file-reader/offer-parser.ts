import {plainToInstance} from 'class-transformer';
import {isEmail, validateSync} from 'class-validator';
import {CreateOfferDto} from '../../modules/offer/dto/create-offer.dto.js';
import {Offer} from '../../types/offer.type.js';
import {OFFER_TSV} from './offer-tsv-format.js';

function parseBoolean(value: string): boolean {
  if (value !== 'true' && value !== 'false') {
    throw new Error(`Некорректное логическое значение: ${value}`);
  }
  return value === 'true';
}

function parseFields(line: string): unknown[] {
  const fields = line.split(OFFER_TSV.separator);
  if (fields.length === OFFER_TSV.columns + 1 && fields.at(-1) === OFFER_TSV.version) {
    return fields.slice(0, -1).map((field) => JSON.parse(field) as unknown);
  }
  if (fields.length === OFFER_TSV.columns) {
    return parseLegacyFields(fields);
  }
  throw new Error(`Некорректное количество полей TSV: ${fields.length}`);
}

function parseLegacyFields(fields: string[]): unknown[] {
  const [title, description, date, city, previewImage, images, premium, favorite,
    rating, housingType, rooms, guests, price, amenities, author, latitude, longitude] = fields;
  const publicationDate = new Date(date);
  return [
    title, description, Number.isNaN(publicationDate.getTime()) ? date : publicationDate.toISOString(), city,
    previewImage, images.split(OFFER_TSV.legacyListSeparator), parseBoolean(premium), parseBoolean(favorite),
    parseNumber(rating.replace(',', '.')), housingType, parseNumber(rooms), parseNumber(guests), parseNumber(price),
    amenities.split(OFFER_TSV.legacyListSeparator), author, parseNumber(latitude), parseNumber(longitude),
  ];
}

function parseNumber(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value);
}

export function parseOffer(line: string): Offer {
  const [title, description, publicationDate, city, previewImage, images, isPremium, isFavorite,
    rating, housingType, rooms, guests, price, amenities, author, latitude, longitude] = parseFields(line);
  if (typeof author !== 'string' || !isEmail(author) || typeof isFavorite !== 'boolean') {
    throw new Error('Некорректный email автора или признак избранного');
  }

  const offer = plainToInstance(CreateOfferDto, {
    title, description, publicationDate, city, previewImage, images, isPremium,
    rating, housingType, rooms, guests, price, amenities, coordinates: {latitude, longitude},
  });
  const errors = validateSync(offer);
  if (errors.length > 0) {
    throw new Error(`Некорректные поля предложения: ${errors.map(({property}) => property).join(', ')}`);
  }
  return {...offer, publicationDate: new Date(offer.publicationDate), author, isFavorite, commentCount: 0};
}
