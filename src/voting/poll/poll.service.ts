import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Poll, PollOption } from '../../database/entities';
import { Repository } from 'typeorm';

@Injectable()
export class PollService {
  private readonly logger = new Logger(PollService.name);

  constructor(
    @InjectRepository(Poll)
    private readonly pollRepo: Repository<Poll>,
    @Inject()
    private readonly pollOptionsRepo: Repository<PollOption>
  ) {}
}
