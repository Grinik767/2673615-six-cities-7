import {Container} from 'inversify';
import {types} from '@typegoose/typegoose';
import {Component} from '../../types/index.js';
import {OfferEntity} from './offer.entity.js';
import {OfferModel} from './offer.model.js';
import {OfferService} from './offer-service.interface.js';
import {DefaultOfferService} from './default-offer.service.js';
import {Controller} from '../../libs/rest/index.js';
import {OfferController} from './offer.controller.js';

export function createOfferContainer(): Container {
  const container = new Container();
  container.bind<types.ModelType<OfferEntity>>(Component.OfferModel).toConstantValue(OfferModel);
  container.bind<OfferService>(Component.OfferService).to(DefaultOfferService).inSingletonScope();
  container.bind<Controller>(Component.OfferController).to(OfferController).inSingletonScope();
  return container;
}
