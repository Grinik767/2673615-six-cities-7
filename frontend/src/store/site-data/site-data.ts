import { createSlice } from '@reduxjs/toolkit';

import type { SiteData } from '../../types/state';
import { StoreSlice, SubmitStatus } from '../../const';
import { fetchOffers, fetchOffer, fetchPremiumOffers, fetchComments, postComment, postFavorite, fetchFavoriteOffers, logoutUser } from '../action';

const initialState: SiteData = {
  offers: [],
  isOffersLoading: false,
  offersRequestId: null,
  offer: null,
  isOfferLoading: false,
  offerRequestId: null,
  favoriteOffers: [],
  isFavoriteOffersLoading: false,
  favoritesRequestId: null,
  premiumOffers: [],
  premiumCity: null,
  comments: [],
  commentsRequestId: null,
  commentSubmitRequestId: null,
  commentStatus: SubmitStatus.Still,
};

export const siteData = createSlice({
  name: StoreSlice.SiteData,
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchOffers.pending, (state, action) => {
        state.isOffersLoading = true;
        state.offersRequestId = action.meta.requestId;
      })
      .addCase(fetchOffers.fulfilled, (state, action) => {
        if (state.offersRequestId === action.meta.requestId) {
          state.offers = action.payload;
          state.isOffersLoading = false;
        }
      })
      .addCase(fetchOffers.rejected, (state, action) => {
        if (state.offersRequestId === action.meta.requestId) {
          state.isOffersLoading = false;
        }
      })
      .addCase(fetchFavoriteOffers.pending, (state, action) => {
        state.isFavoriteOffersLoading = true;
        state.favoritesRequestId = action.meta.requestId;
      })
      .addCase(fetchFavoriteOffers.fulfilled, (state, action) => {
        if (state.favoritesRequestId === action.meta.requestId) {
          state.favoriteOffers = action.payload;
          state.isFavoriteOffersLoading = false;
        }
      })
      .addCase(fetchFavoriteOffers.rejected, (state, action) => {
        if (state.favoritesRequestId === action.meta.requestId) {
          state.isFavoriteOffersLoading = false;
        }
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.favoritesRequestId = null;
        state.favoriteOffers = [];
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchOffer.pending, (state, action) => {
        state.offer = null;
        state.isOfferLoading = true;
        state.offerRequestId = action.meta.requestId;
        state.comments = [];
        state.commentsRequestId = null;
        state.commentSubmitRequestId = null;
        state.commentStatus = SubmitStatus.Still;
      })
      .addCase(fetchOffer.fulfilled, (state, action) => {
        if (state.offerRequestId === action.meta.requestId) {
          state.offer = action.payload;
          state.isOfferLoading = false;
        }
      })
      .addCase(fetchOffer.rejected, (state, action) => {
        if (state.offerRequestId === action.meta.requestId) {
          state.isOfferLoading = false;
        }
      })
      .addCase(fetchPremiumOffers.pending, (state, action) => {
        state.premiumCity = action.meta.arg;
        state.premiumOffers = [];
      })
      .addCase(fetchPremiumOffers.fulfilled, (state, action) => {
        if (state.premiumCity === action.meta.arg) {
          state.premiumOffers = action.payload;
        }
      })
      .addCase(fetchComments.pending, (state, action) => {
        state.commentsRequestId = action.meta.requestId;
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        if (state.commentsRequestId === action.meta.requestId) {
          const fetchedIds = new Set(action.payload.map(({ id }) => id));
          state.comments = [...action.payload, ...state.comments.filter(({ id }) => !fetchedIds.has(id))];
        }
      })
      .addCase(postComment.pending, (state, action) => {
        state.commentSubmitRequestId = action.meta.requestId;
        state.commentStatus = SubmitStatus.Pending;
      })
      .addCase(postComment.fulfilled, (state, action) => {
        if (state.commentSubmitRequestId === action.meta.requestId) {
          state.comments = [action.payload, ...state.comments.filter(({ id }) => id !== action.payload.id)];
          state.commentStatus = SubmitStatus.Fullfilled;
        }
      })
      .addCase(postComment.rejected, (state, action) => {
        if (state.commentSubmitRequestId === action.meta.requestId) {
          state.commentStatus = SubmitStatus.Rejected;
        }
      })
      .addCase(postFavorite.fulfilled, (state, action) => {
        const updatedOffer = action.payload;
        state.offers = state.offers.map((offer) => offer.id === updatedOffer.id ? updatedOffer : offer);
        state.premiumOffers = state.premiumOffers.map((offer) => offer.id === updatedOffer.id ? updatedOffer : offer);

        if (state.offer && state.offer.id === updatedOffer.id) {
          state.offer = updatedOffer;
        }

        state.favoriteOffers = state.favoriteOffers.filter((offer) => offer.id !== updatedOffer.id);
        if (updatedOffer.isFavorite) {
          state.favoriteOffers.push(updatedOffer);
        }
      });
  }
});
