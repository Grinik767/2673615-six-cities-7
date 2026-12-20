import { createSelector } from '@reduxjs/toolkit';

import type { State } from '../../types/state';
import type { Offer, OfferPreview, Comment } from '../../types/types';
import { Comparator, MAX_COMMENTS, StoreSlice, SubmitStatus } from '../../const';
import { getCity, getSorting } from '../site-process/selectors';

export const getIsOffersLoading = ({ [StoreSlice.SiteData]: siteData }: State): boolean => siteData.isOffersLoading;
export const getOffers = ({ [StoreSlice.SiteData]: siteData}: State): OfferPreview[] => siteData.offers;

export const getIsFavoriteOffersLoading = ({ [StoreSlice.SiteData]: siteData }: State): boolean => siteData.isFavoriteOffersLoading;
export const getFavoriteOffers = ({ [StoreSlice.SiteData]: siteData}: State): OfferPreview[] => siteData.favoriteOffers;

export const getIsOfferLoading = ({ [StoreSlice.SiteData]: siteData }: State): boolean => siteData.isOfferLoading;
export const getOffer = ({ [StoreSlice.SiteData]: siteData }: State): Offer | null => siteData.offer;

export const getPremiumOffers = ({ [StoreSlice.SiteData]: siteData }: State): OfferPreview[] => siteData.premiumOffers;
export const getComments = ({ [StoreSlice.SiteData]: siteData }: State): Comment[] => siteData.comments;
export const getCommentStatus = ({ [StoreSlice.SiteData]: siteData }: State): SubmitStatus => siteData.commentStatus;

export const selectOffers = createSelector(
  [getOffers, getCity, getSorting],
  (offers, city, sorting) => offers.filter((offer) => offer.city.name === city.name).sort(Comparator[sorting])
);

export const selectComments = createSelector(
  [getComments],
  (comments) => [...comments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, MAX_COMMENTS)
);
