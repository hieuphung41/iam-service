import { registerAs } from '@nestjs/config';

export default registerAs('rabbitmq', () => ({
  uri: process.env.RABBITMQ_URI as string,
  exchange: process.env.RABBITMQ_EXCHANGE as string,
  queue: process.env.RABBITMQ_QUEUE as string,
  routingKey: process.env.RABBITMQ_ROUTING_KEY as string,
}));