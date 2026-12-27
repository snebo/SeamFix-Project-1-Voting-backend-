import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Poll,
  PollOption,
  User,
  UserRoles,
  Vote,
} from '../../database/entities';
import { DataSource, LessThanOrEqual, Repository } from 'typeorm';
import { CreatePollDto } from './dto/create-poll.dto';
import { UsersService } from '../../users/users.service';
import { VotingStatesTypes } from '../../common/types/voting-states.types';
import { UpdatePollDto } from './dto/update-poll.dto';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PollOptionResult, PollResult } from './poll.controller';
import {
  MappedPollOption,
  PollDetailResult,
  PollStatsResult,
  PollStatus,
  PollWithCount,
} from './types/poll.types';

@Injectable()
export class PollService {
  private readonly logger = new Logger(PollService.name);

  constructor(
    @InjectRepository(Poll)
    private readonly pollRepo: Repository<Poll>,
    @InjectRepository(Vote)
    private readonly voteRepo: Repository<Vote>,
    private readonly userService: UsersService,
    private readonly dataSource: DataSource, // using this to save failed db transactions
  ) {}

  async createPoll(adminId: string, details: CreatePollDto): Promise<Poll> {
    const validPollOptions: Partial<PollOption>[] = await Promise.all(
      details.options.map(async (options) => {
        if (!options.userId) return { label: options.label, user: null };
        const user = await this.userService.findOneWithPasskey({
          id: options.userId,
        });
        if (!user) throw new NotFoundException('User Not Found');
        if (user.state !== details.state)
          throw new BadRequestException(
            `User ${user.name} is Not in the ${details.state.toUpperCase()} voting state district`,
          );
        return { label: options.label ?? user.name, user };
      }),
    );
    // I kept everything in a transaction that way if any write fails, it all reverts
    return this.dataSource.transaction(async (manager) => {
      for (const option of validPollOptions) {
        if (option.user && !option.user.roles.includes(UserRoles.CANDIDATE)) {
          option.user.roles = [...option.user.roles, UserRoles.CANDIDATE];
          await manager.save(User, option.user);
        }
      }

      const poll = manager.create(Poll, {
        title: details.title,
        description: details.description,
        state: details.state,
        expiresAt: details.expiresAt,
        createdBy: adminId,
        options: validPollOptions.map(({ label, user }) => ({
          label,
          userId: user?.id ?? null,
        })) as PollOption[],
      });
      return manager.save(Poll, poll);
    });
  }

  async findAll(): Promise<Poll[]> {
    return await this.pollRepo.find({
      where: { deleted: false },
      relations: ['options'],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string): Promise<PollDetailResult> {
    const poll = (await this.pollRepo
      .createQueryBuilder('poll')
      .leftJoinAndSelect('poll.options', 'option')
      .leftJoinAndSelect('option.user', 'user')
      .where('poll.id = :id AND poll.deleted = false', { id })
      .loadRelationCountAndMap('poll.totalVoteCount', 'poll.votes')
      .loadRelationCountAndMap('option.voteCount', 'option.votes')
      .getOne()) as unknown as PollWithCount;

    if (!poll) throw new NotFoundException('Poll not found');

    return this.mapPollToDetailResult(poll);
  }

  async findByState(state: VotingStatesTypes): Promise<PollDetailResult[]> {
    const polls = (await this.pollRepo
      .createQueryBuilder('poll')
      .leftJoinAndSelect('poll.options', 'option')
      .where('poll.state = :state AND poll.deleted = false', { state })
      .orderBy('poll.created_at', 'DESC')
      .loadRelationCountAndMap('poll.totalVoteCount', 'poll.votes')
      .loadRelationCountAndMap('option.voteCount', 'option.votes')
      .getMany()) as unknown as PollWithCount[];

    return polls.map((poll) => this.mapPollToDetailResult(poll));
  }

  async updatePoll(id: string, dto: UpdatePollDto): Promise<Poll> {
    const poll = await this.pollRepo.findOne({
      where: { id, deleted: false },
    });

    if (!poll) throw new NotFoundException('Poll not found');

    if (new Date() > new Date(poll.expiresAt)) {
      throw new BadRequestException('Cannot update an expired poll');
    }
    if (!poll.isActive) {
      throw new BadRequestException('Cannot update an inactive poll');
    }

    Object.assign(poll, dto);
    return this.pollRepo.save(poll);
  }

  async softDeletePoll(
    id: string,
    adminId: string,
  ): Promise<{ message: string }> {
    const poll = await this.pollRepo.findOne({
      where: { id, deleted: false },
    });

    if (!poll) throw new NotFoundException('Poll not found');

    poll.deleted = true;
    poll.deletedBy = adminId;
    poll.isActive = false;

    await this.pollRepo.save(poll);
    return {
      message: 'Poll deleted',
    };
  }

  async getPollResult(pollId: string): Promise<PollResult> {
    const poll = await this.pollRepo.findOne({
      where: { id: pollId, deleted: false },
      relations: ['options'],
    });

    if (!poll) throw new NotFoundException('Poll not found');
    const isExpired = new Date() > new Date(poll.expiresAt);
    if (poll.isActive && !isExpired) {
      throw new BadRequestException(
        'Results are not available yet — this poll is still active',
      );
    }
    return this.buildPollResult(poll);
  }

  async getAllCompletedPollResults(): Promise<PollResult[]> {
    const completedPolls = await this.pollRepo
      .createQueryBuilder('poll')
      .leftJoinAndSelect('poll.options', 'options')
      .where('poll.deleted = false')
      .andWhere('(poll.isActive = false OR poll.expiresAt <= :now)', {
        now: new Date(),
      })
      .orderBy('poll.expiresAt', 'DESC')
      .getMany();

    if (!completedPolls.length) {
      return [];
    }
    return Promise.all(
      completedPolls.map((poll) => this.buildPollResult(poll)),
    );
  }

  private async buildPollResult(poll: Poll): Promise<PollResult> {
    const voteCounts: { pollOptionId: string; count: string }[] =
      await this.voteRepo
        .createQueryBuilder('vote')
        .select('vote.pollOptionId', 'pollOptionId')
        .addSelect('COUNT(vote.id)', 'count')
        .where('vote.pollId = :pollId', { pollId: poll.id })
        .groupBy('vote.pollOptionId')
        .getRawMany();

    // Map into a lookup for O(1) access per option
    const countMap = new Map(
      voteCounts.map(({ pollOptionId, count }) => [
        pollOptionId,
        parseInt(count, 10),
      ]),
    );

    const totalVotes = [...countMap.values()].reduce((sum, c) => sum + c, 0);

    const options: PollOptionResult[] = poll.options.map((option) => {
      const voteCount = countMap.get(option.id) ?? 0;
      return {
        optionId: option.id,
        label: option.label,
        voteCount,
        percentage:
          totalVotes === 0
            ? 0
            : Math.round((voteCount / totalVotes) * 100 * 10) / 10, // 1 decimal place
      };
    });

    // Sort options by vote count descending so winner is always first
    options.sort((a, b) => b.voteCount - a.voteCount);

    return {
      pollId: poll.id,
      title: poll.title,
      description: poll.description,
      state: poll.state,
      expiresAt: poll.expiresAt,
      totalVotes,
      options,
    };
  }

  async getDeletedPolls(): Promise<Poll[]> {
    return this.pollRepo.find({ where: { deleted: true } });
  }

  async getPollsByUserOptionStats(userId: string): Promise<PollStatsResult[]> {
    const rawPolls = (await this.pollRepo
      .createQueryBuilder('poll')
      .leftJoinAndSelect('poll.options', 'option')
      .where(
        'poll.id IN (SELECT "pollId" FROM poll_options WHERE "userId" = :userId)',
        { userId },
      )
      .loadRelationCountAndMap('poll.totalVoteCount', 'poll.votes')
      .loadRelationCountAndMap('option.voteCount', 'option.votes')
      .getMany()) as unknown as PollWithCount[];
    return rawPolls.map((poll): PollStatsResult => {
      const { totalVoteCount = 0, options = [] } = poll;
      const optionsWithStats: MappedPollOption[] = options.map((opt) => {
        const optVotes = opt.voteCount ?? 0;
        return {
          ...(opt as PollOption),
          voteCount: optVotes,
          percentage: totalVotesSafe(optVotes, totalVoteCount),
        };
      });

      const targetUserOption = optionsWithStats.find(
        (opt) => opt.userId === userId,
      );
      return {
        ...(poll as Poll),
        options: optionsWithStats,
        userStats: {
          optionId: targetUserOption?.id,
          votes: targetUserOption?.voteCount ?? 0,
          percentage: targetUserOption?.percentage ?? 0,
        },
      };
    });
  }

  private mapPollToDetailResult(poll: PollWithCount): PollDetailResult {
    const { totalVoteCount = 0, options = [] } = poll;

    const mappedOptions = options.map((opt) => {
      const votes = opt.voteCount ?? 0;
      return {
        ...(opt as PollOption),
        // Candidates' email addresses are not part of a ballot.
        user: opt.user
          ? ({ id: opt.user.id, name: opt.user.name } as User)
          : opt.user,
        voteCount: votes,
        percentage: totalVotesSafe(votes, totalVoteCount),
      };
    });

    return {
      ...(poll as Poll),
      options: mappedOptions,
      totalVoteCount,
      status: this.resolvePollStatus(poll),
    };
  }

  private resolvePollStatus(poll: Poll): PollStatus {
    if (!poll.isActive) return PollStatus.CLOSED;

    const now = new Date();
    const created = new Date(poll.created_at);
    const expires = new Date(poll.expiresAt);

    if (now > expires) return PollStatus.EXPIRED;

    const ageInHours = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
    if (ageInHours < 24) return PollStatus.NEW;

    return PollStatus.ACTIVE;
  }

  @Cron(CronExpression.EVERY_HOUR)
  async purgeDeletedPolls(): Promise<void> {
    const cutoff = new Date();
    cutoff.setHours(cutoff.getHours() - 24);

    const stalePools = await this.pollRepo.find({
      where: {
        deleted: true,
        updated_at: LessThanOrEqual(cutoff),
      },
      relations: ['options'],
    });

    if (!stalePools.length) return;

    await this.dataSource.transaction(async (manager) => {
      for (const poll of stalePools) {
        // Delete options first to avoid FK constraint violations
        await manager.delete(PollOption, { pollId: poll.id });
        await manager.delete(Poll, { id: poll.id });
      }
    });
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expirePolls(): Promise<void> {
    await this.pollRepo
      .createQueryBuilder()
      .update(Poll)
      .set({ isActive: false })
      .where('expiresAt <= :now', { now: new Date() })
      .andWhere('isActive = true')
      .andWhere('deleted = false')
      .execute();
  }
}

function totalVotesSafe(votes: number, total: number): number {
  if (total <= 0) return 0;
  return Number(((votes / total) * 100).toFixed(2));
}
