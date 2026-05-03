import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Roles } from '../decorators/role.decorator';
import { Request } from 'express';
import { JwtPayload } from '../auth.service';
import { UserRoles } from '../../database/entities';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger('RoleGuard');
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.get(Roles, context.getHandler());
    if (!roles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request['user'] as JwtPayload;

    this.logger.debug('checking roles for' + JSON.stringify(user));
    if (!matchRoles(roles, user.roles)) {
      throw new ForbiddenException(
        'You do not have permission to access this resource',
      );
    }
    return true;
  }
}

function matchRoles(required: UserRoles[], userRoles: UserRoles[]): boolean {
  return required.some((role) => userRoles.includes(role));
}
