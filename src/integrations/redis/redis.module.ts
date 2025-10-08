import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { redisStore } from 'cache-manager-redis-store';
import type { RedisClientOptions } from 'redis';
import { RedisService } from './redis.service';

@Module({
  imports: [
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => ({
        store: await redisStore({
          socket: {
            host: config.get<string>('redis.host')!,
            port: config.get<number>('redis.port')!,
          },
          password: config.get<string>('redis.password'),
          ttl: config.get<number>('redis.ttlSeconds')!,
        }),
        ttl: config.get<number>('redis.ttlSeconds')! * 1000, // Convert to milliseconds
      }),
    }),
  ],
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisIntegrationModule {}