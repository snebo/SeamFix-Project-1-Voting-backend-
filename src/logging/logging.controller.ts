import { Controller, Get, UseGuards } from '@nestjs/common';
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
    return this.requestLogger.getLogs();
  }
}
