import { plainToInstance } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, validateSync } from 'class-validator';

class EnvironmentVariables {
  @IsEnum(['development', 'staging', 'production'] as unknown as Record<string, string>)
  @IsString()
  NODE_ENV!: 'development' | 'staging' | 'production';

  @IsInt()
  PORT!: number;

  @IsString() DB_HOST!: string;
  @IsInt() DB_PORT!: number;
  @IsString() DB_USER!: string;
  @IsString() DB_PASSWORD!: string;
  @IsString() DB_NAME!: string;

  @IsString() JWT_SECRET!: string;
  @IsString() JWT_EXPIRES_IN!: string;
  @IsString() JWT_REFRESH_SECRET!: string;
  @IsString() JWT_REFRESH_EXPIRES_IN!: string;

  @IsString() RABBITMQ_URI!: string;
  @IsString() RABBITMQ_EXCHANGE!: string;
  @IsString() RABBITMQ_QUEUE!: string;
  @IsString() RABBITMQ_ROUTING_KEY!: string;

  @IsString() REDIS_HOST!: string;
  @IsInt() REDIS_PORT!: number;
  @IsOptional() @IsString() REDIS_PASSWORD?: string;
  @IsInt() REDIS_TTL_SECONDS!: number;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, { enableImplicitConversion: true });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length) {
    throw new Error(errors.toString());
  }
  return validated;
}