import { Controller, Get } from '@nestjs/common';
import { DEMO_ACCOUNTS, isDemoMode } from './demo.config';

@Controller('demo')
export class DemoController {
  /** Lets the sign-in page offer the demo accounts only when they exist. */
  @Get()
  info() {
    return isDemoMode()
      ? { enabled: true, accounts: DEMO_ACCOUNTS }
      : { enabled: false, accounts: [] };
  }
}
