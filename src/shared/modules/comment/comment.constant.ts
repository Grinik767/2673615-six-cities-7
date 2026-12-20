export const MAX_COMMENT_COUNT = 50;
export const COMMENT_LIMITS = {
  text: {minimum: 5, maximum: 1024},
  rating: {minimum: 1, maximum: 5},
} as const;
