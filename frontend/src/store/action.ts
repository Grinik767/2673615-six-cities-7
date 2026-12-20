import type { History } from 'history';
import type { AxiosInstance, AxiosError } from 'axios';
import { createAsyncThunk } from '@reduxjs/toolkit';

import type { UserAuth, Offer, OfferPreview, Comment, CommentAuth, FavoriteAuth, UserRegister, NewOffer, CityName } from '../types/types';
import type { ApiUser, ApiOffer, ApiOfferPreview, ApiComment } from '../types/api';
import { toOffer, toOfferPreview, toOfferFields, toComment } from '../types/api';
import { ApiRoute, AppRoute, HttpCode } from '../const';
import { Token } from '../utils';

type Extra = {
  api: AxiosInstance;
  history: History;
};

type ThunkConfig = { extra: Extra };

const getOfferUrl = (id: string) => `${ApiRoute.Offers}/${id}`;
const getCommentsUrl = (id: string) => `${getOfferUrl(id)}${ApiRoute.Comments}`;

export const fetchOffers = createAsyncThunk<OfferPreview[], undefined, ThunkConfig>(
  'offers/fetch',
  async (_, { extra: { api } }) => {
    const { data } = await api.get<ApiOfferPreview[]>(ApiRoute.Offers, { params: { includeCoordinates: true } });
    return data.map(toOfferPreview);
  });

export const fetchFavoriteOffers = createAsyncThunk<OfferPreview[], undefined, ThunkConfig>(
  'offers/fetch-favorite',
  async (_, { extra: { api } }) => {
    const { data } = await api.get<ApiOfferPreview[]>(ApiRoute.Favorite, { params: { includeCoordinates: true } });
    return data.map(toOfferPreview);
  });

export const fetchOffer = createAsyncThunk<Offer, string, ThunkConfig>(
  'offer/fetch',
  async (id, { extra: { api } }) => {
    const { data } = await api.get<ApiOffer>(getOfferUrl(id));
    return toOffer(data);
  });

export const postOffer = createAsyncThunk<void, NewOffer, ThunkConfig>(
  'offer/post-offer',
  async (offer, { extra: { api, history } }) => {
    const { data } = await api.post<ApiOffer>(ApiRoute.Offers, {
      ...toOfferFields(offer),
      publicationDate: new Date().toISOString(),
      rating: 1,
    });
    history.push(`${AppRoute.Property}/${data.id}`);
  });

export const editOffer = createAsyncThunk<void, Offer, ThunkConfig>(
  'offer/edit-offer',
  async (offer, { extra: { api, history } }) => {
    const { data } = await api.patch<ApiOffer>(getOfferUrl(offer.id), toOfferFields(offer));
    history.push(`${AppRoute.Property}/${data.id}`);
  });

export const deleteOffer = createAsyncThunk<void, string, ThunkConfig>(
  'offer/delete-offer',
  async (id, { extra: { api, history } }) => {
    await api.delete(getOfferUrl(id));
    history.push(AppRoute.Root);
  });

export const fetchPremiumOffers = createAsyncThunk<OfferPreview[], CityName, ThunkConfig>(
  'offers/fetch-premium',
  async (city, { extra: { api } }) => {
    const { data } = await api.get<ApiOfferPreview[]>(ApiRoute.Premium, { params: { city, includeCoordinates: true } });
    return data.map(toOfferPreview);
  });

export const fetchComments = createAsyncThunk<Comment[], string, ThunkConfig>(
  'offer/fetch-comments',
  async (id, { extra: { api } }) => {
    const { data } = await api.get<ApiComment[]>(getCommentsUrl(id));
    return data.map(toComment);
  });

export const fetchUserStatus = createAsyncThunk<string, undefined, ThunkConfig>(
  'user/fetch-status',
  async (_, { extra: { api } }) => {
    if (!Token.get()) {
      return '';
    }
    const { data } = await api.get<ApiUser>(ApiRoute.Login);
    return data.email;
  });

export const loginUser = createAsyncThunk<string, UserAuth, ThunkConfig>(
  'user/login',
  async (credentials, { extra: { api } }) => {
    const { data } = await api.post<ApiUser & { token: string }>(ApiRoute.Login, credentials);
    Token.save(data.token);
    return data.email;
  });

export const logoutUser = createAsyncThunk<void, undefined>(
  'user/logout',
  () => {
    Token.drop();
  });

export const registerUser = createAsyncThunk<void, UserRegister, ThunkConfig>(
  'user/register',
  async ({ email, password, name, avatar, isPro }, { extra: { api, history } }) => {
    const fields = { email, password, name, type: isPro ? 'pro' : 'regular' };
    if (avatar) {
      const payload = new FormData();
      Object.entries(fields).forEach(([key, value]) => payload.append(key, value));
      payload.append('avatar', avatar);
      await api.post(ApiRoute.Register, payload);
    } else {
      await api.post(ApiRoute.Register, fields);
    }
    history.push(AppRoute.Login);
  });

export const postComment = createAsyncThunk<Comment, CommentAuth, ThunkConfig>(
  'offer/post-comment',
  async ({ id, comment, rating }, { extra: { api } }) => {
    const { data } = await api.post<ApiComment>(getCommentsUrl(id), { text: comment, rating });
    return toComment(data);
  });

export const postFavorite = createAsyncThunk<Offer, FavoriteAuth, ThunkConfig>(
  'offer/post-favorite',
  async ({ id, status }, { extra: { api, history } }) => {
    try {
      const { data } = await api.request<ApiOffer>({
        method: status ? 'post' : 'delete',
        url: `${getOfferUrl(id)}/favorite`,
      });
      return toOffer(data);
    } catch (error) {
      if ((error as AxiosError).response?.status === HttpCode.NoAuth) {
        history.push(AppRoute.Login);
      }
      throw error;
    }
  });
