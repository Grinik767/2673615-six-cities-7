import {Container} from 'inversify';
import {types} from '@typegoose/typegoose';
import {Component} from '../../types/index.js';
import {CommentEntity} from './comment.entity.js';
import {CommentModel} from './comment.model.js';
import {CommentService} from './comment-service.interface.js';
import {DefaultCommentService} from './default-comment.service.js';
import {Controller} from '../../libs/rest/index.js';
import {CommentController} from './comment.controller.js';

export function createCommentContainer(): Container {
  const container = new Container();
  container.bind<types.ModelType<CommentEntity>>(Component.CommentModel).toConstantValue(CommentModel);
  container.bind<CommentService>(Component.CommentService).to(DefaultCommentService).inSingletonScope();
  container.bind<Controller>(Component.CommentController).to(CommentController).inSingletonScope();
  return container;
}
