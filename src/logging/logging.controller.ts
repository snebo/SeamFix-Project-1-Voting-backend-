import { Controller, ForbiddenException, Get, UseGuards } from '@nestjs/common';
import { isDemoMode } from '../demo/demo.config';
import { RequestLogInterceptor } from './interceptors/request-log.interceptor';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/role.guard';
import { Roles } from '../auth/decorators/role.decorator';
import { UserRoles } from '../database/entities';

@UseGuards(AuthGuard, RolesGuard)
@Controller('logs')
export class LoggingController {
  constructor(private requestLogger: RequestLogInterceptor) {}
  @Roles([UserRoles.ADMIN])
  @Get()
  getLogs() {
    // The demo admin is public, and logs hold visitors' IP addresses.
    if (isDemoMode()) {
      throw new ForbiddenException('Logs are hidden in the demo');
    }
    return this.requestLogger.getLogs();
  }
}
