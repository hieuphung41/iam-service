import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

@Injectable()
export class RedisService {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  async set<T>(key: string, value: T, ttlSeconds?: number) {
    await this.cache.set(key, value, ttlSeconds ? ttlSeconds * 1000 : undefined);
  }

  async get<T>(key: string): Promise<T | null> {
    return (await this.cache.get<T>(key)) ?? null;
  }

  async del(key: string) {
    await this.cache.del(key);
  }
}