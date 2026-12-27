import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Vote } from '../../database/entities';
import { InjectRepository } from '@nestjs/typeorm';
import { CastVoteDto } from './dto/cast-vote.dto';
import { PollService } from '../poll/poll.service';
import { UsersService } from '../../users/users.service';
import { isUniqueViolation } from '../../common/is-unique-violation';

@Injectable()
export class VoteService {
  private readonly logger = new Logger(VoteService.name);

  constructor(
    @InjectRepository(Vote)
    private readonly voteRepo: Repository<Vote>,
    @Inject()
    private readonly pollService: PollService,
    @Inject()
    private readonly userService: UsersService,
    private readonly dataSource: DataSource,
  ) {}

  async castVote(dto: CastVoteDto, userId: string): Promise<Vote> {
    const poll = await this.pollService.findOne(dto.pollId);
    if (!poll) throw new NotFoundException('Poll not found');

    if (!poll.isActive) {
      throw new BadRequestException('This poll is no longer active');
    }

    if (new Date() > new Date(poll.expiresAt)) {
      throw new BadRequestException('This poll has expired');
    }

    const user = await this.userService.findOne({ id: userId });

    if (!user) throw new NotFoundException('User not found');

    if (user.state !== poll.state) {
      throw new BadRequestException(
        `You are not eligible to vote in this poll — ` +
          `poll is for ${poll.state} but your state is ${user.state}`,
      );
    }

    const optionBelongsToPoll = poll.options.some(
      (o) => o.id === dto.pollOptionId,
    );

    if (!optionBelongsToPoll) {
      throw new BadRequestException(
        'The selected option does not belong to this poll',
      );
    }

    const existingVote = await this.voteRepo.findOne({
      where: { userId, pollId: dto.pollId },
    });

    if (existingVote) {
      throw new ConflictException('You have already voted on this poll');
    }

    return this.dataSource.transaction(async (manager) => {
      const vote = manager.create(Vote, {
        userId,
        pollId: dto.pollId,
        pollOptionId: dto.pollOptionId,
      });

      try {
        return await manager.save(Vote, vote);
      } catch (error) {
        // Two requests at once can both pass the check above.
        if (isUniqueViolation(error)) {
          throw new ConflictException('You have already voted on this poll');
        }
        throw error;
      }
    });
  }

  async findVotesByUser(userId: string): Promise<Vote[]> {
    const user = await this.userService.findOne({ id: userId });
    if (!user) throw new NotFoundException('User not found');

    return this.voteRepo.find({
      where: { userId },
      relations: ['poll', 'poll.options', 'pollOption'],
      order: { created_at: 'DESC' },
      select: {
        id: true,
        created_at: true,
        poll: {
          id: true,
          title: true,
          description: true,
          state: true,
          expiresAt: true,
          isActive: true,
          options: {
            id: true,
            label: true,
          },
        },
        pollOption: {
          id: true,
          label: true,
        },
      },
    });
  }

  async findOneVote(voteId: string, userId: string): Promise<Vote> {
    const vote = await this.voteRepo.findOne({
      where: { id: voteId, userId }, // userId scoped — user can only see their own
      relations: ['poll', 'pollOption'],
      select: {
        id: true,
        created_at: true,
        poll: {
          id: true,
          title: true,
          state: true,
          expiresAt: true,
          isActive: true,
        },
        pollOption: {
          id: true,
          label: true,
        },
      },
    });

    if (!vote) throw new NotFoundException('Vote not found');
    return vote;
  }
}
