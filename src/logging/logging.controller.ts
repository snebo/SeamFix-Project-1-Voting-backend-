import { Controller, Get } from '@nestjs/common';
import { RequestLogInterceptor } from './interceptors/request-log.interceptor';

@Controller('logs')
export class LoggingController {
  constructor(private requestLogger: RequestLogInterceptor) {}
  @Get()
  getLogs() {
    return this.requestLogger.getLogs();
  }
}
