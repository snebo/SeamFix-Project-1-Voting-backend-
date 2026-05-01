import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    credentials: true,
  });
  app.enableShutdownHooks();
  const config = app.get(ConfigService);
  await app.listen(config.get<number>('PORT', 3000));
  Logger.log(`Application is running on ${await app.getUrl()}`);
}
void bootstrap();
