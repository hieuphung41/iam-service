import { Module } from '@nestjs/common';
import { RabbitMQModule as GolevelupRabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { ConfigService } from '@nestjs/config';
import { RabbitMQProducer } from './rabbitmq.producer';
import { RabbitMQConsumer } from './rabbitmq.consumer';

@Module({
  imports: [
    GolevelupRabbitMQModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        exchanges: [{ name: config.get<string>('rabbitmq.exchange')!, type: 'topic' }],
        uri: config.get<string>('rabbitmq.uri')!,
        connectionInitOptions: { wait: true, timeout: 30000 },
        enableControllerDiscovery: true,
      }),
    }),
  ],
  providers: [RabbitMQProducer, RabbitMQConsumer],
  exports: [RabbitMQProducer],
})
export class RabbitMQIntegrationModule {}