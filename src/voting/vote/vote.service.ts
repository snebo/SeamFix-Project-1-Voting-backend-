import { Injectable, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Vote } from '../../database/entities';

@Injectable()
export class VoteService {
  private readonly logger = new Logger(VoteService.name);

  constructor(private readonly voteRepo: Repository<Vote>) {}
}
