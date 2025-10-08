import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import rabbitmqConfig from './config/rabbitmq.config';
import redisConfig from './config/redis.config';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { RabbitMQIntegrationModule } from './integrations/rabbitmq/rabbitmq.module';
import { RedisIntegrationModule } from './integrations/redis/redis.module';
import { IamModule } from './iam.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [appConfig, databaseConfig, rabbitmqConfig, redisConfig],
      validate: validateEnv,
    }),
    DatabaseModule,
    RabbitMQIntegrationModule,
    RedisIntegrationModule,
    IamModule,
  ],
})
export class AppModule {}
