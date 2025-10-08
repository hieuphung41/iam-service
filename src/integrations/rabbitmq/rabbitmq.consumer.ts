import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RabbitMQConsumer {
  private readonly logger = new Logger(RabbitMQConsumer.name);

  constructor(private readonly config: ConfigService) {}

  @RabbitSubscribe({
    exchange: process.env.RABBITMQ_EXCHANGE!,
    routingKey: process.env.RABBITMQ_ROUTING_KEY!,
    queue: process.env.RABBITMQ_QUEUE!,
  })
  async handleMessage(message: unknown) {
    this.logger.log(`Received message: ${JSON.stringify(message)}`);
    // process message...
  }
}