import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ThrottlerModule } from '@nestjs/throttler';
import { HealthModule } from './health/health.module';
import { APP_FILTER } from '@nestjs/core';
import { HttpExceptionFilter } from './logging/exceptions-filters/http-exception.filter';
import { ConfigModule } from '@nestjs/config';
import { validate } from './configuration/env-validation';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [
    //TODO: add throttler ot app guard
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 10,
        },
      ],
    }),
    ConfigModule.forRoot({
      envFilePath: ['.env'],
      isGlobal: true,
      cache: true,
      validate: validate,
    }),
    HealthModule,
    DatabaseModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
