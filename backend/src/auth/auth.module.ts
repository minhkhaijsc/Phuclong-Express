import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { DatabaseModule } from '../database/database.module';
import { SystemLogsModule } from '../system-logs/system-logs.module';
import { khoaTruyCap } from './khoa-jwt';

/**
 * Auth Module
 */
@Module({
  imports: [
    DatabaseModule,
    SystemLogsModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    // registerAsync: đọc khoá lúc dựng module (sau khi ConfigModule đã nạp .env),
    // không phải lúc import tệp — nếu không, chạy local sẽ báo thiếu khoá.
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({ secret: khoaTruyCap(), signOptions: { expiresIn: '15m' } }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtStrategy, PassportModule],
})
export class AuthModule {}
