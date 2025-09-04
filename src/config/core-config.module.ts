import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './app.config';
import databaseConfig from './database.config';
import { validationSchema } from './validation.schema';
import emailConfig from './email.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', `.env.${process.env.NODE_ENV}`],
      load: [appConfig, databaseConfig, emailConfig],
      validationSchema,
      expandVariables: true,
    }),
  ],
})
export class CoreConfigModule {}
