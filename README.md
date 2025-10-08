# IAM Service

Identity & Access Management microservice built with NestJS, TypeScript, PostgreSQL, Redis, and RabbitMQ.

## Features

- **Authentication**: JWT-based login/logout with refresh tokens
- **Authorization**: Role-based access control (RBAC) with fine-grained permissions
- **Password Management**: Secure password change, reset, and temporary passwords
- **Audit Logging**: Comprehensive audit trail for all actions
- **Account Management**: User accounts with employee data synchronization
- **Security**: Account locking, failed login protection, device tracking

## Architecture

```
src/
├── entities/           # TypeORM entities
├── services/           # Business logic services
├── controllers/        # HTTP controllers
├── guards/            # Authentication & authorization guards
├── dto/               # Data Transfer Objects
├── common/            # Shared utilities and decorators
├── config/            # Configuration files
├── database/          # Database configuration
└── integrations/      # External service integrations (Redis, RabbitMQ)
```

## Database Schema

### Accounts Table
- User account information with denormalized employee data
- Role-based permissions (SUPER_ADMIN, ADMIN, MANAGER, EMPLOYEE)
- Account status tracking (ACTIVE, LOCKED, SUSPENDED)
- Failed login attempt protection

### Refresh Tokens Table
- Secure token management with device tracking
- Token lifecycle management (creation, usage, revocation)

### Temporary Passwords Table
- Password reset and temporary access management
- Time-based expiration

### Audit Logs Table
- Comprehensive audit trail for all actions
- IP address and user agent tracking

## API Endpoints

### Authentication
- `POST /auth/login` - User login
- `POST /auth/refresh` - Token refresh
- `POST /auth/logout` - User logout
- `GET /auth/profile` - Get user profile

### Password Management
- `POST /auth/change-password` - Change password
- `POST /auth/reset-password` - Request password reset
- `POST /auth/confirm-reset-password` - Complete password reset

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Account Locking**: Automatic lockout after failed attempts
- **Device Tracking**: Track login devices and sessions
- **Audit Logging**: Complete audit trail for compliance
- **Password Security**: Bcrypt hashing with salt
- **Role-Based Access**: Hierarchical permission system

## Environment Variables

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=iam_service

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_TTL_SECONDS=60

# RabbitMQ
RABBITMQ_URI=amqp://guest:guest@localhost:5672
RABBITMQ_EXCHANGE=iam.exchange
RABBITMQ_QUEUE=iam.queue
RABBITMQ_ROUTING_KEY=iam.route
```

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Start the service:
```bash
# Development
npm run start:dev

# Production
npm run start:prod
```

## Usage Examples

### Protect endpoints with permissions:
```typescript
@Controller('users')
@UseGuards(IamAuthGuard, PermissionGuard)
export class UsersController {
  @Get()
  @RequirePermission({ resource: 'users', action: 'read' })
  async getUsers() {
    // Only users with 'users:read' permission can access
  }
}
```

### Check permissions in services:
```typescript
const canAccess = await this.authorizationService.canAccessDepartment(userId, departmentId);
const canManage = await this.authorizationService.canManageUser(managerId, employeeId);
```

## License

MIT