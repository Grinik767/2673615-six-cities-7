import { BACKEND_URL } from '../api';
import { CityLocation } from '../const';
import type { CityName, Comment, Location, NewOffer, Offer, OfferPreview, User } from './types';

export type ApiUser = Pick<User, 'name' | 'email'> & {
  id: string;
  avatar: string;
  type: 'regular' | 'pro';
};

export type ApiOfferPreview = Omit<OfferPreview, 'city' | 'location' | 'type'> & {
  city: CityName;
  coordinates: Location;
  housingType: OfferPreview['type'];
  publicationDate: string;
  commentCount: number;
};

export type OfferFields = Pick<NewOffer, 'title' | 'description' | 'previewImage' | 'images' | 'isPremium' | 'price'> & {
  city: CityName;
  coordinates: Location;
  housingType: NewOffer['type'];
  rooms: number;
  guests: number;
  amenities: NewOffer['goods'];
};

export type ApiOffer = ApiOfferPreview & OfferFields & { author: ApiUser };

export type ApiComment = Pick<Comment, 'id' | 'rating'> & {
  text: string;
  publicationDate: string;
  author: ApiUser;
};

const resolveImage = (image: string) => new URL(image, `${BACKEND_URL.replace(/\/$/, '')}/`).href;

const toUser = ({ name, email, avatar, type }: ApiUser): User => ({
  name, email, avatarUrl: resolveImage(avatar), isPro: type === 'pro',
});

export const toOfferPreview = ({
  id, price, rating, title, isPremium, isFavorite, previewImage, city, coordinates, housingType,
}: ApiOfferPreview): OfferPreview => ({
  id, price, rating, title, isPremium, isFavorite,
  previewImage: resolveImage(previewImage),
  city: { name: city, location: CityLocation[city] },
  location: coordinates,
  type: housingType,
});

export const toOffer = (offer: ApiOffer): Offer => ({
  ...toOfferPreview(offer),
  bedrooms: offer.rooms,
  maxAdults: offer.guests,
  goods: offer.amenities,
  description: offer.description,
  images: offer.images.map(resolveImage),
  host: toUser(offer.author),
});

export const toOfferFields = (offer: NewOffer): OfferFields => ({
  title: offer.title,
  description: offer.description,
  previewImage: offer.previewImage,
  images: offer.images,
  isPremium: offer.isPremium,
  price: offer.price,
  city: offer.city.name,
  coordinates: offer.location,
  housingType: offer.type,
  rooms: offer.bedrooms,
  guests: offer.maxAdults,
  amenities: offer.goods,
});

export const toComment = ({ id, text, publicationDate, rating, author }: ApiComment): Comment => ({
  id, rating, comment: text, date: publicationDate, user: toUser(author),
});
