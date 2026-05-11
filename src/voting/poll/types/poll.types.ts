import { Poll, PollOption } from '../../../database/entities';

interface PollOptionWithCount extends PollOption {
  voteCount?: number;
}

/** Poll with dynamic total count and the augmented options */
export interface PollWithCount extends Poll {
  totalVoteCount?: number;
  options: PollOptionWithCount[];
}

/** The final shape returned to your frontend */
export interface MappedPollOption extends PollOption {
  voteCount: number;
  percentage: number;
}

export interface PollStatsResult extends Omit<Poll, 'options'> {
  options: MappedPollOption[];
  userStats: {
    optionId?: string;
    votes: number;
    percentage: number;
  };
}

export enum PollStatus {
  NEW = 'NEW',
  ACTIVE = 'ACTIVE',
  CLOSED = 'CLOSED',
  EXPIRED = 'EXPIRED',
}

export interface PollDetailResult extends Poll {
  totalVoteCount: number;
  status: PollStatus;
  options: (PollOption & {
    voteCount: number;
    percentage: number;
  })[];
}