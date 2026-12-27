import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../database/entities';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { VotingStatesTypes } from '../common/types/voting-states.types';
import { isUniqueViolation } from '../common/is-unique-violation';
import { maskEmail } from '../demo/demo.config';

interface UserFindOptions {
  id?: string;
  email?: string;
}
// TODO :change this to a dto
type UserUpdatableFields = Pick<User, 'email' | 'state' | 'passkey'>;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async createUser(userDetails: CreateUserDto): Promise<User> {
    const user = this.userRepository.create({
      name: userDetails.firstName + ' ' + userDetails.lastName,
      email: userDetails.email,
      passkey: userDetails.password,
      state: userDetails.state as VotingStatesTypes,
    });
    try {
      return await this.userRepository.save(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }

  async update(
    userId: string,
    dto: Partial<UserUpdatableFields>,
  ): Promise<User> {
    const user = await this.findOne({ id: userId });
    if (!user) throw new NotFoundException('User not found');

    const { email, state, passkey } = dto;
    const sanitized: Partial<User> = {};
    if (email !== undefined) sanitized.email = email;
    if (state !== undefined) sanitized.state = state;
    if (passkey !== undefined) sanitized.passkey = passkey;

    Object.assign(user, sanitized);
    return this.userRepository.save(user);
  }

  async findOne(findOptions: UserFindOptions): Promise<User | null> {
    const { id, email } = findOptions;
    let user: User | null;
    if (id) {
      user = await this.userRepository.findOne({ where: { id } });
    } else if (email) {
      user = await this.userRepository.findOneBy({ email });
    } else {
      throw new Error('invalid find options');
    }
    return user;
  }

  async adminUpdate(dto: Partial<User>): Promise<User> {
    if (!dto.id) throw new BadRequestException('User id is required');

    const user = await this.findOne({ id: dto.id });
    if (!user) throw new NotFoundException('User not found');

    Object.assign(user, dto);
    return this.userRepository.save(user);
  }

  async userProfile(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['votes'],
      select: [
        'id',
        'email',
        'name',
        'state',
        'roles',
        'created_at',
        'authorized_at',
        'authorized_by',
        'votes',
      ],
    });
    if (!user) throw new NotFoundException('User not found');
    this.logger.debug(`\nVOtes: ${JSON.stringify(user.votes)}`);
    return user;
  }

  async findOneWithPasskey(findOptions: UserFindOptions): Promise<User> {
    let user: User | null;
    if (findOptions.email) {
      user = await this.userRepository.findOne({
        where: { email: findOptions.email },
        select: ['id', 'email', 'passkey', 'roles', 'state'],
      });
    } else if (findOptions.id) {
      user = await this.userRepository.findOne({
        where: { id: findOptions.id },
        select: ['id', 'email', 'passkey', 'roles', 'state'],
      });
    } else throw new Error('invalid find options');
    if (!user) throw new NotFoundException('user not found');
    return user;
  }

  async findAll(): Promise<User[]> {
    const users = await this.userRepository.find({
      select: ['id', 'name', 'email', 'state', 'roles'],
    });
    return users.map((user) => ({ ...user, email: maskEmail(user.email) }));
  }

  /** One user without the password hash, for admin views. */
  async findPublicById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: ['id', 'name', 'email', 'state', 'roles'],
    });
    if (!user) throw new NotFoundException('User not found');
    return { ...user, email: maskEmail(user.email) };
  }

  async findAllUsersByState(state: VotingStatesTypes): Promise<User[]> {
    return await this.userRepository.find({ where: { state } });
  }

  async findOneWithRefreshToken(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
      select: ['id', 'email', 'state', 'roles', 'refresh_token_hash'],
    });
  }

  async updateRefreshToken(
    id: string,
    refresh_token_hash: string,
  ): Promise<void> {
    await this.userRepository.update(id, { refresh_token_hash });
  }

  async clearRefreshToken(id: string): Promise<void> {
    await this.userRepository.update(id, { refresh_token_hash: '' });
  }
}
