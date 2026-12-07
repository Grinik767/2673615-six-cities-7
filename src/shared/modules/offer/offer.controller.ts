import {inject, injectable} from 'inversify';
import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {AuthenticatedRequest, BaseController, DocumentExistsMiddleware, HttpError, HttpMethod, PrivateRouteMiddleware, RequestBody, RequestParams, ValidateDtoMiddleware, ValidateObjectIdMiddleware} from '../../libs/rest/index.js';
import {Logger} from '../../libs/logger/index.js';
import {Component} from '../../types/index.js';
import {fillDTO} from '../../helpers/index.js';
import {UserService} from '../user/user-service.interface.js';
import {OfferService} from './offer-service.interface.js';
import {CreateOfferDto} from './dto/create-offer.dto.js';
import {UpdateOfferDto} from './dto/update-offer.dto.js';
import {OfferQueryDto, PremiumOfferQueryDto} from './dto/offer-query.dto.js';
import {OfferRdo} from './rdo/offer.rdo.js';
import {OfferPreviewRdo} from './rdo/offer-preview.rdo.js';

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
    const privateRoute = new PrivateRouteMiddleware();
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
    this.addRoute({path: '/favorites', method: HttpMethod.Get, handler: this.favorites, middlewares: [privateRoute]});
    this.addRoute({path: '/:offerId', method: HttpMethod.Get, handler: this.show, middlewares: [validateOfferId, offerExists]});
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Patch,
      handler: this.update,
      middlewares: [privateRoute, validateOfferId, new ValidateDtoMiddleware(UpdateOfferDto, {partial: true}), offerExists],
    });
    this.addRoute({path: '/:offerId', method: HttpMethod.Delete, handler: this.delete, middlewares: [privateRoute, validateOfferId, offerExists]});
    this.addRoute({path: '/:offerId/favorite', method: HttpMethod.Post, handler: this.addFavorite, middlewares: [privateRoute, validateOfferId, offerExists]});
    this.addRoute({path: '/:offerId/favorite', method: HttpMethod.Delete, handler: this.removeFavorite, middlewares: [privateRoute, validateOfferId, offerExists]});
  }

  public async index({query, tokenPayload}: Request<RequestParams, RequestBody, unknown, OfferQueryDto>, res: Response): Promise<void> {
    const [offers, favorites] = await Promise.all([
      this.offerService.find(query.limit),
      this.findFavoriteIds(tokenPayload?.id),
    ]);
    this.ok(res, fillDTO(OfferPreviewRdo, offers.map((offer) => ({
      ...offer.toObject({virtuals: true}),
      isFavorite: favorites.has(offer.id),
    }))));
  }

  public async premium({query, tokenPayload}: Request, res: Response): Promise<void> {
    const {city} = query as unknown as PremiumOfferQueryDto;
    const [offers, favorites] = await Promise.all([
      this.offerService.findPremiumByCity(city),
      this.findFavoriteIds(tokenPayload?.id),
    ]);
    this.ok(res, fillDTO(OfferPreviewRdo, offers.map((offer) => ({
      ...offer.toObject({virtuals: true}),
      isFavorite: favorites.has(offer.id),
    }))));
  }

  public async show({params, tokenPayload}: Request<OfferParams>, res: Response): Promise<void> {
    const [result, favorites] = await Promise.all([
      this.offerService.findById(params.offerId),
      this.findFavoriteIds(tokenPayload?.id),
    ]);
    const offer = this.requireDocument(result, 'Offer');
    this.ok(res, fillDTO(OfferRdo, {...offer.toObject({virtuals: true}), isFavorite: favorites.has(offer.id)}));
  }

  public async create({body, tokenPayload}: AuthenticatedRequest<CreateOfferRequest>, res: Response): Promise<void> {
    const offer = await this.offerService.create({...body, author: tokenPayload.id});
    this.created(res, fillDTO(OfferRdo, offer.toObject({virtuals: true})));
  }

  public async update({params, body, tokenPayload}: AuthenticatedRequest<UpdateOfferRequest>, res: Response): Promise<void> {
    const userId = tokenPayload.id;
    await this.requireAuthor(params.offerId, userId);
    const offer = this.requireDocument(await this.offerService.updateById(params.offerId, body), 'Offer');
    const favorites = await this.findFavoriteIds(userId);
    this.ok(res, fillDTO(OfferRdo, {...offer.toObject({virtuals: true}), isFavorite: favorites.has(offer.id)}));
  }

  public async delete({params, tokenPayload}: AuthenticatedRequest<Request<OfferParams>>, res: Response): Promise<void> {
    await this.requireAuthor(params.offerId, tokenPayload.id);
    this.requireDocument(await this.offerService.deleteById(params.offerId), 'Offer');
    this.noContent(res);
  }

  public async favorites({tokenPayload}: AuthenticatedRequest, res: Response): Promise<void> {
    const offers = await this.userService.findFavorites(tokenPayload.id);
    this.ok(res, fillDTO(OfferPreviewRdo, offers.map((offer) => ({
      ...offer.toObject({virtuals: true}),
      isFavorite: true,
    }))));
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
    this.ok(res, fillDTO(OfferRdo, {...offer.toObject({virtuals: true}), isFavorite}));
  }

  private async findFavoriteIds(userId?: string): Promise<Set<string>> {
    const user = userId ? await this.userService.findById(userId) : null;
    return new Set(user?.favorites?.map(String));
  }

  private async requireAuthor(offerId: string, userId: string): Promise<void> {
    if (!await this.offerService.isAuthor(offerId, userId)) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Only the offer author can change the offer', 'OfferController');
    }
  }
}
