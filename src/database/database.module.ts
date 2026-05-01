import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseConfig } from './database.config';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule], // important
      inject: [ConfigService],
      useFactory: (config: ConfigService) => DatabaseConfig(config),
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
