import { Module } from '@nestjs/common';
import { VoteService } from './vote.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Vote } from '../../database/entities';
import { VoteController } from './vote.controller';
import { UsersModule } from '../../users/users.module';
import { PollModule } from '../poll/poll.module';

@Module({
  imports: [TypeOrmModule.forFeature([Vote]), UsersModule, PollModule],
  providers: [VoteService],
  controllers: [VoteController],
})
export class VoteModule {}
