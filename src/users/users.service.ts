import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User, VotingStatesTypes } from '../database/entities';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';

interface UserFindOptions {
  id?: string;
  email?: string;
}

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
      throw new BadRequestException(error);
    }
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

  async findOneWithPasskey(email: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { email },
      select: ['id', 'email', 'passkey', 'roles', 'state'],
    });
  }

  async findAll(): Promise<User[]> {
    return await this.userRepository.find();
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
