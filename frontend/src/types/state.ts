import store from '../store';

import type { Offer, OfferPreview, Comment, City, CityName, SortName, User } from './types';
import { AuthorizationStatus, SubmitStatus } from '../const';


export type SiteData = {
    offers: OfferPreview[];
    isOffersLoading: boolean;
    offersRequestId: string | null;
    offer: Offer | null;
    isOfferLoading: boolean;
    offerRequestId: string | null;
    favoriteOffers: OfferPreview[];
    isFavoriteOffersLoading: boolean;
    favoritesRequestId: string | null;
    premiumOffers: OfferPreview[];
    premiumCity: CityName | null;
    comments: Comment[];
    commentsRequestId: string | null;
    commentSubmitRequestId: string | null;
    commentStatus: SubmitStatus;
};

export type SiteProcess = {
    city: City;
    sorting: SortName;
}

export type UserProcess = {
    authorizationStatus: AuthorizationStatus;
    user: User['email'];
}

export type State = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
