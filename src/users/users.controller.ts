import { Controller, Get, HttpCode, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { HttpStatusCode } from 'axios';
import { User, UserRoles } from '../database/entities';
import { AuthGuard } from '../auth/guards/auth.guard';
import { Roles } from '../auth/decorators/role.decorator';
import { RolesGuard } from '../auth/guards/role.guard';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(AuthGuard, RolesGuard)
  @Roles([UserRoles.ADMIN])
  @HttpCode(HttpStatusCode.Ok)
  @Get()
  async findAll(): Promise<User[]> {
    return this.usersService.findAll();
  }
}
