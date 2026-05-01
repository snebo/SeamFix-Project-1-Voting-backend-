import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequestLog } from '../database/entities';
import { RequestLogInterceptor } from './interceptors/request-log.interceptor';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { HttpExceptionFilter } from './exceptions-filters/http-exception.filter';
import { LoggingController } from './logging.controller';

@Module({
  imports: [TypeOrmModule.forFeature([RequestLog])],
  providers: [
    RequestLogInterceptor,
    { provide: APP_INTERCEPTOR, useClass: RequestLogInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
  controllers: [LoggingController],
})
export class LoggingModule {}
