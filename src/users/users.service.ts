import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entity/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  create(user: Partial<User>) {
    const u = this.usersRepo.create(user);
    return this.usersRepo.save(u);
  }

  findByEmail(email: string) {
    return this.usersRepo.findOne({ where: { email } });
  }

  findById(id: string) {
    return this.usersRepo.findOne({ where: { id } });
  }

  async setCurrentRefreshToken(hashedToken: string, userId: string) {
    await this.usersRepo.update(userId, { hashedRefreshToken: hashedToken });
  }

  async removeRefreshToken(userId: string) {
    await this.usersRepo.update(userId, { hashedRefreshToken: undefined });
  }
}
