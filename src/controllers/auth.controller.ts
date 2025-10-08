import { Controller, Post, Body, UseGuards, Request, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { IamAuthGuard } from '../guards/iam-auth.guard';
import { AuthenticationService } from '../services/authentication.service';
import { PasswordService } from '../services/password.service';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { ConfirmResetPasswordDto } from '../dto/confirm-reset-password.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthenticationService,
    private readonly passwordService: PasswordService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Request() req: any,
  ) {
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];
    
    return this.authService.login(loginDto, ipAddress, userAgent);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: any,
  ) {
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];
    
    return this.authService.refreshToken(refreshTokenDto, ipAddress, userAgent);
  }

  @UseGuards(IamAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Request() req: any,
  ) {
    await this.authService.logout(refreshTokenDto.refreshToken, req.user.id);
    return { message: 'Logged out successfully' };
  }

  @UseGuards(IamAuthGuard)
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @Request() req: any,
  ) {
    const ipAddress = req.ip || req.connection.remoteAddress;
    await this.passwordService.changePassword(req.user.id, changePasswordDto, ipAddress);
    return { message: 'Password changed successfully' };
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
    @Request() req: any,
  ) {
    const ipAddress = req.ip || req.connection.remoteAddress;
    return this.passwordService.requestPasswordReset(resetPasswordDto.email, ipAddress);
  }

  @Public()
  @Post('confirm-reset-password')
  @HttpCode(HttpStatus.OK)
  async confirmResetPassword(
    @Body() confirmResetDto: ConfirmResetPasswordDto,
    @Request() req: any,
  ) {
    const ipAddress = req.ip || req.connection.remoteAddress;
    await this.passwordService.confirmPasswordReset(confirmResetDto, ipAddress);
    return { message: 'Password reset successfully' };
  }

  @UseGuards(IamAuthGuard)
  @Get('profile')
  async getProfile(@Request() req: any) {
    return {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      accountType: req.user.accountType,
      fullName: req.user.fullName,
      departmentId: req.user.departmentId,
      departmentName: req.user.departmentName,
      positionId: req.user.positionId,
      positionName: req.user.positionName,
    };
  }
}
