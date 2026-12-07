import {User} from './user.type.js';

export const CITIES = ['Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf'] as const;
export const HOUSING_TYPES = ['apartment', 'house', 'room', 'hotel'] as const;
export const AMENITIES = ['Breakfast', 'Air conditioning', 'Laptop friendly workspace', 'Baby seat', 'Washer', 'Towels', 'Fridge'] as const;

export type City = typeof CITIES[number];
export type HousingType = typeof HOUSING_TYPES[number];
export type Amenity = typeof AMENITIES[number];
export type Coordinates = {latitude: number; longitude: number};

export type Offer = {
  title: string;
  description: string;
  publicationDate: Date;
  city: City;
  previewImage: string;
  images: string[];
  isPremium: boolean;
  isFavorite: boolean;
  rating: number;
  housingType: HousingType;
  rooms: number;
  guests: number;
  price: number;
  amenities: Amenity[];
  author: User['email'];
  commentCount: number;
  coordinates: Coordinates;
};
