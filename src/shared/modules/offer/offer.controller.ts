import {inject, injectable} from 'inversify';
import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {BaseController, DocumentExistsMiddleware, HttpError, HttpMethod, RequestBody, RequestParams, ValidateDtoMiddleware, ValidateObjectIdMiddleware} from '../../libs/rest/index.js';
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
    @inject(Component.UserService) userService: UserService,
  ) {
    super(logger);
    const validateOfferId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(offerService, 'Offer', 'offerId');
    const authorExists = new DocumentExistsMiddleware(userService, 'Offer author', 'author', {
      source: 'body',
      statusCode: StatusCodes.BAD_REQUEST,
    });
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
      middlewares: [new ValidateDtoMiddleware(CreateOfferDto), authorExists],
    });
    this.addRoute({
      path: '/premium',
      method: HttpMethod.Get,
      handler: this.premium,
      middlewares: [new ValidateDtoMiddleware(PremiumOfferQueryDto, {source: 'query'})],
    });
    this.addRoute({path: '/favorites', method: HttpMethod.Get, handler: this.favorites});
    this.addRoute({path: '/:offerId', method: HttpMethod.Get, handler: this.show, middlewares: [validateOfferId, offerExists]});
    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Patch,
      handler: this.update,
      middlewares: [validateOfferId, new ValidateDtoMiddleware(UpdateOfferDto, {partial: true}), offerExists],
    });
    this.addRoute({path: '/:offerId', method: HttpMethod.Delete, handler: this.delete, middlewares: [validateOfferId, offerExists]});
    this.addRoute({path: '/:offerId/favorite', method: HttpMethod.Post, handler: this.addFavorite, middlewares: [validateOfferId, offerExists]});
    this.addRoute({path: '/:offerId/favorite', method: HttpMethod.Delete, handler: this.removeFavorite, middlewares: [validateOfferId, offerExists]});
  }

  public async index({query}: Request<RequestParams, RequestBody, unknown, OfferQueryDto>, res: Response): Promise<void> {
    const offers = await this.offerService.find(query.limit);
    this.ok(res, fillDTO(OfferPreviewRdo, offers.map((offer) => offer.toObject({virtuals: true}))));
  }

  public async premium({query}: Request, res: Response): Promise<void> {
    const {city} = query as unknown as PremiumOfferQueryDto;
    const offers = await this.offerService.findPremiumByCity(city);
    this.ok(res, fillDTO(OfferPreviewRdo, offers.map((offer) => offer.toObject({virtuals: true}))));
  }

  public async show({params}: Request<OfferParams>, res: Response): Promise<void> {
    const offer = this.requireDocument(await this.offerService.findById(params.offerId), 'Offer');
    this.ok(res, fillDTO(OfferRdo, offer.toObject({virtuals: true})));
  }

  public async create({body}: CreateOfferRequest, res: Response): Promise<void> {
    const offer = await this.offerService.create(body);
    this.created(res, fillDTO(OfferRdo, offer.toObject({virtuals: true})));
  }

  public async update({params, body}: UpdateOfferRequest, res: Response): Promise<void> {
    const offer = this.requireDocument(await this.offerService.updateById(params.offerId, body), 'Offer');
    this.ok(res, fillDTO(OfferRdo, offer.toObject({virtuals: true})));
  }

  public async delete({params}: Request<OfferParams>, res: Response): Promise<void> {
    this.requireDocument(await this.offerService.deleteById(params.offerId), 'Offer');
    this.noContent(res);
  }

  public favorites(_req: Request, _res: Response): void {
    throw new HttpError(StatusCodes.NOT_IMPLEMENTED, 'Not implemented', 'OfferController');
  }

  public addFavorite(_req: Request, _res: Response): void {
    throw new HttpError(StatusCodes.NOT_IMPLEMENTED, 'Not implemented', 'OfferController');
  }

  public removeFavorite(_req: Request, _res: Response): void {
    throw new HttpError(StatusCodes.NOT_IMPLEMENTED, 'Not implemented', 'OfferController');
  }
}
