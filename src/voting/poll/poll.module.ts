import { Module } from '@nestjs/common';
import { PollService } from './poll.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Poll, PollOption, Vote } from '../../database/entities';
import { UsersModule } from '../../users/users.module';
import { PollController } from './poll.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Poll, PollOption, Vote]),
    UsersModule,
  ],
  providers: [PollService],
  exports: [PollService],
  controllers: [PollController],
})
export class PollModule {}
