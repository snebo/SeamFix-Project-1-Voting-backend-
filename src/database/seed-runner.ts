import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';

import { AppModule } from '../app.module';
import { seed } from './seed';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const dataSource = app.get(DataSource);

    await seed(dataSource);

    console.log('Seed completed');

    await app.close();

    process.exit(0);
  } catch (err) {
    console.error(err);

    await app.close();

    process.exit(1);
  }
}

bootstrap();
