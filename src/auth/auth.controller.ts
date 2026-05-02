import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
  Req,
} from '@nestjs/common';
import type { Request as ExpressRequest } from 'express';
import { AuthService, type JwtPayload } from './auth.service';
import { HttpStatusCode } from 'axios';
import { LoginDto } from './dto/login.dto';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { AuthGuard } from './guards/auth.guard';
import { CurrentUser } from './decorators/user.decorator';
import { RefreshGuard } from './guards/refresh.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @HttpCode(HttpStatusCode.Ok)
  @Post('login')
  async logIn(@Body() loginDetails: LoginDto) {
    return this.authService.signIn(loginDetails.email, loginDetails.password);
  }

  @HttpCode(HttpStatusCode.Ok)
  @Post('sign-up')
  async signUp(@Body() signupDetails: CreateUserDto) {
    return this.authService.signUp(signupDetails);
  }

  @UseGuards(AuthGuard)
  @Get('profile')
  profile(@CurrentUser() user: JwtPayload) {
    return user;
  }

  @UseGuards(RefreshGuard)
  @Post('refresh')
  refresh(@CurrentUser() user: JwtPayload, @Req() req: ExpressRequest) {
    return this.authService.refresh(user.sub, req.refreshToken as string);
  }

  @UseGuards(AuthGuard)
  @Post('sign-out')
  signOut(@CurrentUser() user: JwtPayload) {
    return this.authService.signOut(user.sub);
  }
}
