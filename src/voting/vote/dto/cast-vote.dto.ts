import { IsNotEmpty, IsUUID } from 'class-validator';

export class CastVoteDto {
  @IsNotEmpty()
  @IsUUID()
  pollOptionId: string;

  @IsNotEmpty()
  @IsUUID()
  pollId: string;
}
