import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private service: AuthService) {}
  @Get('captcha') captcha() { return this.service.captcha(); }
  @Post('register') register(@Body() body: any) { return this.service.register(body); }
  @Post('login') login(@Body() body: any, @Req() req: any) { return this.service.login(body, req); }
  @Post('forgot-password') forgot(@Body() body: any) { return this.service.forgot(body.email || ''); }
  @Post('reset-password') reset(@Body() body: any) { return this.service.reset(body); }
  @Post('logout') @ApiBearerAuth() @UseGuards(JwtAuthGuard) logout(@Req() req: any) {
    return this.service.logout(req.user.userId, req);
  }
}
