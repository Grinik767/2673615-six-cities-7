import {getModelForClass} from '@typegoose/typegoose';
import {UserEntity} from './user.entity.js';
import {normalizeEmail} from './user-email.js';

export const UserModel = getModelForClass(UserEntity);

export async function initializeUsers(): Promise<void> {
  await UserModel.init();
  const users = UserModel.collection.find({email: /@.*[A-Z]/}, {projection: {email: 1}});
  for await (const user of users) {
    const email = normalizeEmail(user.email);
    try {
      await UserModel.updateOne({_id: user._id}, {$set: {email}}).exec();
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        throw new Error('Existing accounts have the same normalized email. Resolve the duplicate before starting.', {cause: error});
      }
      throw error;
    }
  }
}
