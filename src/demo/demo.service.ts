import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { User } from '../database/entities';
import { DEMO_ACCOUNTS, isDemoMode } from './demo.config';
import { seedDemo } from './demo-seed';

const MAX_AGE_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class DemoService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.refresh();
  }

  /**
   * Resets the data once it is a day old, so polls stay open and visitors'
   * changes do not pile up. Also runs at start-up, because a sleeping free
   * server misses its schedule.
   */
  @Cron(CronExpression.EVERY_HOUR)
  async refresh(): Promise<void> {
    if (!isDemoMode()) return;

    const voter = await this.dataSource
      .getRepository(User)
      .findOne({ where: { email: DEMO_ACCOUNTS[0].email } });
    if (voter && Date.now() - voter.created_at.getTime() < MAX_AGE_MS) return;

    await seedDemo(this.dataSource);
    this.logger.log('Demo data reset');
  }
}
