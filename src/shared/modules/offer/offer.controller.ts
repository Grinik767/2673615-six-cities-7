import {inject, injectable} from 'inversify';
import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {DocumentType} from '@typegoose/typegoose';
import {AuthenticatedRequest, BaseController, DocumentExistsMiddleware, HttpError, HttpMethod, PrivateRouteMiddleware, RequestBody, RequestParams, ValidateDtoMiddleware, ValidateObjectIdMiddleware} from '../../libs/rest/index.js';
import {Logger} from '../../libs/logger/index.js';
import {Component} from '../../types/index.js';
import {fillDTO} from '../../helpers/index.js';
import {UserService} from '../user/user-service.interface.js';
import {OfferService} from './offer-service.interface.js';
import {CreateOfferDto} from './dto/create-offer.dto.js';
import {UpdateOfferDto} from './dto/update-offer.dto.js';
import {OfferPreviewQueryDto, OfferQueryDto, PremiumOfferQueryDto} from './dto/offer-query.dto.js';
import {OfferEntity} from './offer.entity.js';
import {OfferRdo} from './rdo/offer.rdo.js';
import {LocatedOfferPreviewRdo, OfferPreviewRdo} from './rdo/offer-preview.rdo.js';

type OfferParams = {offerId: string};
type CreateOfferRequest = Request<RequestParams, RequestBody, CreateOfferDto>;
type UpdateOfferRequest = Request<OfferParams, RequestBody, UpdateOfferDto>;

@injectable()
export class OfferController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.OfferService) private readonly offerService: OfferService,
    @inject(Component.UserService) private readonly userService: UserService,
  ) {
    super(logger);
    const privateRoute = new PrivateRouteMiddleware(userService);
    const validateOfferId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(offerService, 'Offer', 'offerId');
    this.addRoute({
      path: '/',
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [new ValidateDtoMiddleware(OfferQueryDto, {source: 'query'})],
    });
    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [privateRoute, new ValidateDtoMiddleware(CreateOfferDto)],
    });
    this.addRoute({
      path: '/premium',
      method: HttpMethod.Get,
      handler: this.premium,
      middlewares: [new ValidateDtoMiddleware(PremiumOfferQueryDto, {source: 'query'})],
    });
    this.addRoute({
      path: '/favorites',
      method: HttpMethod.Get,
      handler: this.favorites,
      middlewares: [privateRoute, new ValidateDtoMiddleware(OfferPreviewQueryDto, {source: 'query'})],
    });
    this.addRoute({path: '/:offerId', method: HttpMethod.Get, handler: this.show, middlewares: [validateOfferId, offerExists]});
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Patch,
      handler: this.update,
      middlewares: [privateRoute, validateOfferId, new ValidateDtoMiddleware(UpdateOfferDto, {partial: true}), offerExists],
    });
    this.addRoute({path: '/:offerId', method: HttpMethod.Delete, handler: this.remove, middlewares: [privateRoute, validateOfferId]});
    this.addRoute({path: '/:offerId/favorite', method: HttpMethod.Post, handler: this.addFavorite, middlewares: [privateRoute, validateOfferId]});
    this.addRoute({path: '/:offerId/favorite', method: HttpMethod.Delete, handler: this.removeFavorite, middlewares: [privateRoute, validateOfferId]});
  }

  public async index({query, tokenPayload}: Request<RequestParams, RequestBody, unknown, OfferQueryDto>, res: Response): Promise<void> {
    const [offers, favorites] = await Promise.all([
      this.offerService.find(query.limit),
      this.findFavoriteIds(tokenPayload?.id),
    ]);
    BaseController.ok(res, await this.toPreviews(offers, favorites, query.includeCoordinates));
  }

  public async premium({query, tokenPayload}: Request, res: Response): Promise<void> {
    const {city, includeCoordinates} = query as unknown as PremiumOfferQueryDto;
    const [offers, favorites] = await Promise.all([
      this.offerService.findPremiumByCity(city),
      this.findFavoriteIds(tokenPayload?.id),
    ]);
    BaseController.ok(res, await this.toPreviews(offers, favorites, includeCoordinates));
  }

  public async show({params, tokenPayload}: Request<OfferParams>, res: Response): Promise<void> {
    const [result, favorites] = await Promise.all([
      this.offerService.findById(params.offerId),
      this.findFavoriteIds(tokenPayload?.id),
    ]);
    const offer = this.requireDocument(result, 'Offer');
    BaseController.ok(res, await this.toDetails(offer, favorites.has(offer.id)));
  }

  public async create({body, tokenPayload}: AuthenticatedRequest<CreateOfferRequest>, res: Response): Promise<void> {
    const offer = await this.offerService.create({...body, author: tokenPayload.id});
    BaseController.created(res, await this.toDetails(offer, false));
  }

  public async update({params, body, tokenPayload}: AuthenticatedRequest<UpdateOfferRequest>, res: Response): Promise<void> {
    const userId = tokenPayload.id;
    await this.requireAuthor(params.offerId, userId);
    const offer = this.requireDocument(await this.offerService.updateById(params.offerId, body), 'Offer');
    const favorites = await this.findFavoriteIds(userId);
    BaseController.ok(res, await this.toDetails(offer, favorites.has(offer.id)));
  }

  public async remove({params, tokenPayload}: AuthenticatedRequest<Request<OfferParams>>, res: Response): Promise<void> {
    await this.requireAuthor(params.offerId, tokenPayload.id);
    this.requireDocument(await this.offerService.deleteById(params.offerId), 'Offer');
    BaseController.noContent(res);
  }

  public async favorites({tokenPayload, query}: AuthenticatedRequest, res: Response): Promise<void> {
    const offers = await this.userService.findFavorites(tokenPayload.id);
    const {includeCoordinates} = query as unknown as OfferPreviewQueryDto;
    BaseController.ok(res, await this.toPreviews(offers, undefined, includeCoordinates));
  }

  private async toPreviews(
    offers: DocumentType<OfferEntity>[], favorites: ReadonlySet<string> | undefined, includeCoordinates = false
  ): Promise<OfferPreviewRdo[]> {
    const responseType = includeCoordinates ? LocatedOfferPreviewRdo : OfferPreviewRdo;
    const counts = await this.offerService.countComments(offers);
    return offers.map((offer) => fillDTO(responseType, {
      ...offer.toObject({virtuals: true}),
      isFavorite: favorites?.has(offer.id) ?? true,
      commentCount: counts.get(offer.id) ?? 0,
    }));
  }

  private async toDetails(offer: DocumentType<OfferEntity>, isFavorite: boolean): Promise<OfferRdo> {
    const counts = await this.offerService.countComments([offer]);
    return fillDTO(OfferRdo, {
      ...offer.toObject({virtuals: true}), isFavorite, commentCount: counts.get(offer.id) ?? 0,
    });
  }

  public async addFavorite({params, tokenPayload}: AuthenticatedRequest<Request<OfferParams>>, res: Response): Promise<void> {
    await this.setFavorite(params.offerId, tokenPayload.id, true, res);
  }

  public async removeFavorite({params, tokenPayload}: AuthenticatedRequest<Request<OfferParams>>, res: Response): Promise<void> {
    await this.setFavorite(params.offerId, tokenPayload.id, false, res);
  }

  private async setFavorite(offerId: string, userId: string, isFavorite: boolean, res: Response): Promise<void> {
    const offer = this.requireDocument(await this.offerService.findById(offerId), 'Offer');
    this.requireDocument(await this.userService.updateFavorite(userId, {offerId, isFavorite}), 'User or offer');
    BaseController.ok(res, await this.toDetails(offer, isFavorite));
  }

  private async findFavoriteIds(userId?: string): Promise<Set<string>> {
    const ids = userId ? await this.userService.findFavoriteIds(userId) : [];
    return new Set(ids);
  }

  private async requireAuthor(offerId: string, userId: string): Promise<void> {
    const isAuthor = await this.offerService.isAuthor(offerId, userId);
    if (isAuthor === null) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Offer not found', 'OfferController');
    }
    if (!isAuthor) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Only the offer author can change the offer', 'OfferController');
    }
  }
}
