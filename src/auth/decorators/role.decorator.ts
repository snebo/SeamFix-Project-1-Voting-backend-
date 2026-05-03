import { Reflector } from '@nestjs/core';
import { UserRoles } from '../../database/entities';

export const Roles = Reflector.createDecorator<UserRoles[]>();
