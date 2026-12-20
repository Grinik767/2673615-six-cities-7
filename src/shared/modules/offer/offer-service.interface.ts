import {DocumentType} from '@typegoose/typegoose';
import {CreateOfferData} from './dto/create-offer.dto.js';
import {OfferEntity} from './offer.entity.js';
import {City} from '../../types/index.js';
import {DocumentExists} from '../../types/document-exists.interface.js';
import {UpdateOfferDto} from './dto/update-offer.dto.js';

export interface OfferService extends DocumentExists {
  create(dto: CreateOfferData, addToAuthorFavorites?: boolean): Promise<DocumentType<OfferEntity>>;
  findById(id: string): Promise<DocumentType<OfferEntity> | null>;
  find(count?: number): Promise<DocumentType<OfferEntity>[]>;
  findPremiumByCity(city: City): Promise<DocumentType<OfferEntity>[]>;
  updateById(id: string, dto: UpdateOfferDto): Promise<DocumentType<OfferEntity> | null>;
  deleteById(id: string): Promise<DocumentType<OfferEntity> | null>;
  isAuthor(id: string, userId: string): Promise<boolean | null>;
  resumeDeletions(): Promise<void>;
  countComments(offers: DocumentType<OfferEntity>[]): Promise<ReadonlyMap<string, number>>;
  updateCommentStats(id: string): Promise<DocumentType<OfferEntity> | null>;
}
