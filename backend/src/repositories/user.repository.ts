import User, { IUserDocument } from '../models/User.model';
import { BaseRepository } from './base.repository';

export class UserRepository extends BaseRepository<IUserDocument> {
  constructor() {
    super(User);
  }

  async findByEmail(email: string): Promise<IUserDocument | null> {
    return this.model.findOne({ email }).exec();
  }

  async updateTokenBalance(
    userId: string,
    amount: number,
  ): Promise<IUserDocument | null> {
    return this.model
      .findByIdAndUpdate(userId, { $inc: { tokenBalance: amount } }, { new: true })
      .exec();
  }

  async setRefreshToken(userId: string, token: string | null): Promise<void> {
    await this.model
      .findByIdAndUpdate(userId, { refreshToken: token })
      .exec();
  }

  async findByResetToken(token: string): Promise<IUserDocument | null> {
    return this.model
      .findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: new Date() },
      })
      .exec();
  }
}

export const userRepository = new UserRepository();
