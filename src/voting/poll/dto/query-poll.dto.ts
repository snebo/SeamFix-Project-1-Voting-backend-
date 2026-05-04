import { IsEnum, IsOptional } from 'class-validator';
import {
  VotingStates,
  type VotingStatesTypes,
} from '../../../common/types/voting-states.types';

export class PollQueryDto {
  @IsOptional()
  @IsEnum(VotingStates)
  state?: VotingStatesTypes;
}
