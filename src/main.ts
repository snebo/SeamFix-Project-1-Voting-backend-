import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
// import { DataSource } from 'typeorm';
// import { seed } from './database/seed';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Behind Render's proxy every visitor would otherwise share one rate limit.
  app.set('trust proxy', 1);
  app.enableCors({
    credentials: true,
  });
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Uncomment the below if you want to seed random data into a new database
  // const dataSource = app.get(DataSource);
  // await seed(dataSource); // seed database;

  const config = app.get(ConfigService);
  await app.listen(config.get<number>('PORT', 3000));
  Logger.log(`Application is running on ${await app.getUrl()}`);
}
void bootstrap();
