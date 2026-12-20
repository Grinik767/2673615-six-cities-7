import {DocumentType, types} from '@typegoose/typegoose';
import {inject, injectable} from 'inversify';
import {Types} from 'mongoose';
import {City, Component} from '../../types/index.js';
import {Logger} from '../../libs/logger/index.js';
import {CommentEntity} from '../comment/comment.entity.js';
import {UserEntity} from '../user/user.entity.js';
import {CreateOfferData} from './dto/create-offer.dto.js';
import {UpdateOfferDto} from './dto/update-offer.dto.js';
import {OfferEntity} from './offer.entity.js';
import {OfferService} from './offer-service.interface.js';
import {ACTIVE_OFFER, DEFAULT_OFFER_COUNT, MAX_PREMIUM_OFFER_COUNT} from './offer.constant.js';
import {OFFER_LIMITS} from '../../types/offer-limits.js';

@injectable()
export class DefaultOfferService implements OfferService {
  constructor(
    @inject(Component.Logger) private readonly logger: Logger,
    @inject(Component.OfferModel) private readonly offerModel: types.ModelType<OfferEntity>,
    @inject(Component.CommentModel) private readonly commentModel: types.ModelType<CommentEntity>,
    @inject(Component.UserModel) private readonly userModel: types.ModelType<UserEntity>,
  ) {}

  public async create(dto: CreateOfferData, addToAuthorFavorites = false): Promise<DocumentType<OfferEntity>> {
    const result = await this.offerModel.create({...dto, commentCount: 0});
    if (addToAuthorFavorites) {
      try {
        await this.userModel.updateOne({_id: dto.author}, {$addToSet: {favorites: result.id}}).exec();
      } catch (error) {
        await this.deleteById(result.id);
        throw error;
      }
    }
    this.logger.info(`New offer created: ${result.id}`);
    return result.populate('author');
  }

  public async findById(id: string): Promise<DocumentType<OfferEntity> | null> {
    return this.offerModel.findOne({_id: id, ...ACTIVE_OFFER}).populate('author').exec();
  }

  public async find(count = DEFAULT_OFFER_COUNT): Promise<DocumentType<OfferEntity>[]> {
    return this.offerModel.find(ACTIVE_OFFER)
      .sort({publicationDate: -1, _id: -1})
      .limit(count)
      .populate('author')
      .exec();
  }

  public async findPremiumByCity(city: City): Promise<DocumentType<OfferEntity>[]> {
    return this.offerModel.find({city, isPremium: true, ...ACTIVE_OFFER})
      .sort({publicationDate: -1, _id: -1})
      .limit(MAX_PREMIUM_OFFER_COUNT)
      .populate('author')
      .exec();
  }

  public async updateById(id: string, dto: UpdateOfferDto): Promise<DocumentType<OfferEntity> | null> {
    const editableFields: UpdateOfferDto = {
      title: dto.title,
      description: dto.description,
      publicationDate: dto.publicationDate,
      city: dto.city,
      previewImage: dto.previewImage,
      images: dto.images,
      isPremium: dto.isPremium,
      rating: dto.rating,
      housingType: dto.housingType,
      rooms: dto.rooms,
      guests: dto.guests,
      price: dto.price,
      amenities: dto.amenities,
      coordinates: dto.coordinates,
    };
    const update = Object.fromEntries(
      Object.entries(editableFields).filter(([, value]) => value !== undefined)
    );
    return this.offerModel.findOneAndUpdate({_id: id, ...ACTIVE_OFFER}, {$set: update}, {new: true})
      .populate('author')
      .exec();
  }

  public async deleteById(id: string): Promise<DocumentType<OfferEntity> | null> {
    const offer = await this.offerModel.findByIdAndUpdate(id, {$set: {deletionPending: true}}).exec();
    if (offer) {
      await this.finishDeletion(id);
    }
    return offer;
  }

  public async resumeDeletions(): Promise<void> {
    const offers = this.offerModel.find({deletionPending: true}).select('_id').cursor();
    for await (const offer of offers) {
      await this.finishDeletion(offer.id);
    }
  }

  private async finishDeletion(id: string): Promise<void> {
    await this.commentModel.deleteMany({offerId: id}).exec();
    await this.userModel.updateMany({favorites: id}, {$pull: {favorites: id}}).exec();
    await this.offerModel.deleteOne({_id: id, deletionPending: true}).exec();
  }

  public async exists(id: string): Promise<boolean> {
    return (await this.offerModel.exists({_id: id, ...ACTIVE_OFFER})) !== null;
  }

  public async isAuthor(id: string, userId: string): Promise<boolean | null> {
    const offer = await this.offerModel.findById(id).select('author').lean().exec();
    return offer ? String(offer.author) === userId : null;
  }

  public async countComments(offers: DocumentType<OfferEntity>[]): Promise<ReadonlyMap<string, number>> {
    if (offers.length === 0) {
      return new Map();
    }
    const counts = await this.commentModel.aggregate<{_id: Types.ObjectId; count: number}>([
      {$match: {offerId: {$in: offers.map((offer) => offer._id)}}},
      {$group: {_id: '$offerId', count: {$sum: 1}}},
    ]).exec();
    return new Map(counts.map(({_id, count}) => [String(_id), count]));
  }

  public async updateCommentStats(id: string): Promise<DocumentType<OfferEntity> | null> {
    const offerId = new Types.ObjectId(id);
    const {scale} = OFFER_LIMITS.rating;
    for (;;) {
      const current = await this.offerModel.findOne({_id: offerId, ...ACTIVE_OFFER}).select('commentCount').lean().exec();
      if (!current) {
        return null;
      }
      const [stats] = await this.commentModel.aggregate<{rating: number; count: number}>([
        {$match: {offerId}},
        {$group: {_id: '$offerId', rating: {$avg: '$rating'}, count: {$sum: 1}}},
      ]).exec();
      const update = stats
        ? {rating: Math.round(stats.rating * scale) / scale, commentCount: stats.count}
        : {commentCount: 0};
      const result = await this.offerModel.findOneAndUpdate(
        {_id: offerId, ...ACTIVE_OFFER, commentCount: current.commentCount ?? {$exists: false}},
        {$set: update}, {new: true},
      ).exec();
      if (result) {
        return result;
      }
    }
  }
}
