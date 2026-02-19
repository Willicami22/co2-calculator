// src/main.ts

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './common/filters/domain-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ValidationPipe para class-validator en los DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,             // Elimina propiedades no decoradas
      forbidNonWhitelisted: true,  // Lanza error si llegan propiedades extra
      transform: true,             // Convierte tipos automáticamente
    }),
  );

  // Filtro global: captura todas las excepciones en un único punto
  app.useGlobalFilters(new DomainExceptionFilter());

  await app.listen(3000);
}

bootstrap();