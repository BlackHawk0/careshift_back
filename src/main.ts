// import { NestFactory, Reflector } from '@nestjs/core';
// import { AppModule } from './app.module';
// import 'reflect-metadata';
// import { ConfigType } from '@nestjs/config';
// import appConfig from './config/app.config';
// import { ClassSerializerInterceptor } from '@nestjs/common';

// async function bootstrap() {
//   const app = await NestFactory.create(AppModule);
//   const appCfg = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

//   // seerializer
//   app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

//   await app.listen(appCfg.port);
// }
// (async () => {
//   await bootstrap();
// })().catch((error) => {
//   console.error('Error during application bootstrap:', error);
// });

import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import 'reflect-metadata';
import { ConfigType } from '@nestjs/config';
import appConfig from './config/app.config';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const appCfg = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

  // Validation + serialization
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // Swagger (OpenAPI)
  const swaggerConfig = new DocumentBuilder()
    .setTitle('API')
    .setDescription('ShiftCare API docs')
    .setVersion('1.0.0')
    .addBearerAuth() // shows "Authorize" button for JWTs
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig, {
    deepScanRoutes: true,
  });
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(appCfg.port);
  // Optional: log URLs
  console.log(`Server running on http://localhost:${appCfg.port}`);
  console.log(`Swagger docs     http://localhost:${appCfg.port}/docs`);
}

(async () => {
  await bootstrap();
})().catch((error) => {
  console.error('Error during application bootstrap:', error);
});
