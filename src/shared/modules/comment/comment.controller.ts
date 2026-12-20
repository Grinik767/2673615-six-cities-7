import {inject, injectable} from 'inversify';
import {Request, Response} from 'express';
import {AuthenticatedRequest, BaseController, DocumentExistsMiddleware, HttpMethod, PrivateRouteMiddleware, ValidateDtoMiddleware, ValidateObjectIdMiddleware} from '../../libs/rest/index.js';
import {Logger} from '../../libs/logger/index.js';
import {Component} from '../../types/index.js';
import {fillDTO} from '../../helpers/index.js';
import {OfferService} from '../offer/offer-service.interface.js';
import {UserService} from '../user/user-service.interface.js';
import {CommentService} from './comment-service.interface.js';
import {CommentRdo} from './rdo/comment.rdo.js';
import {CreateCommentRequest} from './create-comment-request.type.js';
import {CreateCommentBodyDto} from './dto/create-comment.dto.js';

type CommentParams = {offerId: string};

@injectable()
export class CommentController extends BaseController {
  constructor(
    @inject(Component.Logger) protected readonly logger: Logger,
    @inject(Component.CommentService) private readonly commentService: CommentService,
    @inject(Component.OfferService) offerService: OfferService,
    @inject(Component.UserService) userService: UserService,
  ) {
    super(logger);
    const validateOfferId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(offerService, 'Offer', 'offerId');
    this.addRoute({
      path: '/:offerId/comments',
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [validateOfferId, offerExists],
    });
    this.addRoute({
      path: '/:offerId/comments',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [new PrivateRouteMiddleware(userService), validateOfferId, new ValidateDtoMiddleware(CreateCommentBodyDto), offerExists],
    });
  }

  public async index({params}: Request<CommentParams>, res: Response): Promise<void> {
    const comments = await this.commentService.findByOfferId(params.offerId);
    BaseController.ok(res, comments.map((comment) => fillDTO(CommentRdo, comment.toObject({virtuals: true}))));
  }

  public async create({params, body, tokenPayload}: AuthenticatedRequest<CreateCommentRequest>, res: Response): Promise<void> {
    const comment = this.requireDocument(await this.commentService.create({
      text: body.text,
      rating: body.rating,
      author: tokenPayload.id,
      offerId: params.offerId,
    }), 'Offer');
    BaseController.created(res, fillDTO(CommentRdo, comment.toObject({virtuals: true})));
  }
}
