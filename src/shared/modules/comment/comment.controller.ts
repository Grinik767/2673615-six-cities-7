import {inject, injectable} from 'inversify';
import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {BaseController, DocumentExistsMiddleware, HttpMethod, ValidateDtoMiddleware, ValidateObjectIdMiddleware} from '../../libs/rest/index.js';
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
    const authorExists = new DocumentExistsMiddleware(userService, 'Comment author', 'author', {
      source: 'body',
      statusCode: StatusCodes.BAD_REQUEST,
    });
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
      middlewares: [validateOfferId, new ValidateDtoMiddleware(CreateCommentBodyDto), offerExists, authorExists],
    });
  }

  public async index({params}: Request<CommentParams>, res: Response): Promise<void> {
    const comments = await this.commentService.findByOfferId(params.offerId);
    this.ok(res, fillDTO(CommentRdo, comments.map((comment) => comment.toObject({virtuals: true}))));
  }

  public async create({params, body}: CreateCommentRequest, res: Response): Promise<void> {
    const comment = this.requireDocument(await this.commentService.create({
      text: body.text,
      rating: body.rating,
      author: body.author,
      offerId: params.offerId,
    }), 'Offer');
    this.created(res, fillDTO(CommentRdo, comment.toObject({virtuals: true})));
  }
}
