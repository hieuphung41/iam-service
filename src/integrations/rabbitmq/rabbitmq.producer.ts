import { Injectable } from '@nestjs/common';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RabbitMQProducer {
  constructor(
    private readonly amqpConnection: AmqpConnection,
    private readonly config: ConfigService,
  ) {}

  async publish<T>(routingKey: string, payload: T) {
    const exchange = this.config.get<string>('rabbitmq.exchange')!;
    await this.amqpConnection.publish(exchange, routingKey, payload);
  }
}