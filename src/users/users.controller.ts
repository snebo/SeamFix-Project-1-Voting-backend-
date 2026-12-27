import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { HttpStatusCode } from 'axios';
import { User, UserRoles } from '../database/entities';
import { AuthGuard } from '../auth/guards/auth.guard';
import { Roles } from '../auth/decorators/role.decorator';
import { RolesGuard } from '../auth/guards/role.guard';
import { AdminUsersService } from './admin-users.service';
import { CurrentUser } from '../auth/decorators/user.decorator';
import type { JwtPayload } from '../auth/auth.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly adminService: AdminUsersService,
  ) {}

  @UseGuards(AuthGuard, RolesGuard)
  @Roles([UserRoles.ADMIN])
  @HttpCode(HttpStatusCode.Ok)
  @Get()
  async findAll(): Promise<User[]> {
    return this.usersService.findAll();
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles([UserRoles.ADMIN])
  @HttpCode(HttpStatusCode.Ok)
  @Post('admin/:id')
  async makeUserAdmin(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<User> {
    await this.adminService.makeAdmin(user.sub, id);
    return this.usersService.findPublicById(id);
  }

  @UseGuards(AuthGuard)
  @HttpCode(HttpStatusCode.Ok)
  @Get('user-profile')
  async getUserProfile(@CurrentUser() user: JwtPayload): Promise<User> {
    return this.usersService.userProfile(user.sub);
  }

  @UseGuards(AuthGuard, RolesGuard)
  @Roles([UserRoles.ADMIN])
  @HttpCode(HttpStatusCode.Ok)
  @Get(':id')
  async findUser(@Param('id', ParseUUIDPipe) id: string): Promise<User> {
    return this.usersService.findPublicById(id);
  }
}
