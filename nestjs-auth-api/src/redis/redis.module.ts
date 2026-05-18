import { Module, Global } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createClient, RedisClientType } from 'redis';
import { RedisService } from './redis.service';

@Global()
@Module({
  imports: [
    CacheModule.register({
      // Using in-memory cache as fallback
      // Redis operations are handled directly via RedisService
      ttl: 3600,
    }),
  ],
  providers: [
    RedisService,
    {
      provide: 'REDIS_CLIENT',
      useFactory: async (configService: ConfigService) => {
        const redisUrl = configService.get<string>('REDIS_URL') || 'redis://localhost:6379';
        const client: RedisClientType = createClient({ url: redisUrl });
        
        client.on('error', (err) => {
          console.error('Redis Client Error', err);
        });
        
        await client.connect();
        return client;
      },
      inject: [ConfigService],
    },
  ],
  exports: [CacheModule, RedisService, 'REDIS_CLIENT'],
})
export class RedisModule {}

