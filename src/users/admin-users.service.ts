import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { User, UserRoles } from '../database/entities';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger('AdminUsersService');
  constructor(
    private readonly usersService: UsersService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async makeAdmin(adminId: string, userId: string): Promise<User> {
    const user = await this.usersService.findOneWithPasskey({ id: userId });
    if (!user) throw new NotFoundException('User not found');
    this.logger.debug(`User: ${JSON.stringify(user)}`);
    if (user.roles.includes(UserRoles.ADMIN))
      throw new BadRequestException('User is already an admin');
    const updatedUser: Partial<User> = {
      id: user.id,
      roles: [...user.roles, UserRoles.ADMIN],
      authorized_by: adminId,
      authorized_at: new Date(),
    };

    try {
      return await this.usersService.adminUpdate(updatedUser);
    } catch (e) {
      throw new Error(`Unable to update user: ${e}`);
    }
  }
}
