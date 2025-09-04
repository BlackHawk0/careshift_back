import { Module } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import databaseConfig from 'src/config/database.config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (
        db: ConfigType<typeof databaseConfig>,
      ): TypeOrmModuleOptions => ({
        type: db.type,
        host: db.host,
        port: db.port,
        username: db.username,
        password: db.password,
        database: db.name,
        autoLoadEntities: true,
        synchronize: db.synchronize,
        logging: db.logging,
      }),
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
