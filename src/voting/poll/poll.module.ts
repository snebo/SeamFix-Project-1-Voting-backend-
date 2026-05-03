import { Module } from '@nestjs/common';
import { PollService } from './poll.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Poll } from '../../database/entities';
import { VoteModule } from '../vote/vote.module';

@Module({
  imports: [TypeOrmModule.forFeature([Poll]), VoteModule],
  providers: [PollService],
  exports: [PollService],
})
export class PollModule {}
