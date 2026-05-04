import {
  ArrayMinSize,
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import { IsAtLeastOneHourAhead } from '../../../common/decorators/is-an-hour-ahead.decorator';
import {
  VotingStates,
  type VotingStatesTypes,
} from '../../../common/types/voting-states.types';

export class PollOptionDto {
  @IsNotEmpty()
  @IsString()
  label: string;

  @IsOptional()
  @IsUUID()
  userId?: string;
}

export class CreatePollDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsEnum(VotingStates)
  @IsNotEmpty()
  @Transform(({ value }: TransformFnParams): string => {
    if (typeof value !== 'string') return value as string;
    return value.toLowerCase();
  })
  state: VotingStatesTypes;

  @IsNotEmpty()
  @IsArray()
  @ArrayMinSize(2, { message: "can't have less than two options" })
  @ValidateNested({ each: true })
  @Type(() => PollOptionDto)
  options: PollOptionDto[];

  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  @IsAtLeastOneHourAhead()
  expiresAt: Date;
}
