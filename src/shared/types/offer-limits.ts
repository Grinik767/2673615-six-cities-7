export const OFFER_LIMITS = {
  title: {minimum: 10, maximum: 100},
  description: {minimum: 20, maximum: 1024},
  photos: 6,
  rating: {minimum: 1, maximum: 5, scale: 10},
  rooms: {minimum: 1, maximum: 8},
  guests: {minimum: 1, maximum: 10},
  price: {minimum: 100, maximum: 100000},
  amenities: {minimum: 1},
  latitude: {minimum: -90, maximum: 90},
  longitude: {minimum: -180, maximum: 180},
} as const;
