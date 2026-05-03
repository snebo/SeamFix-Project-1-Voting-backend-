import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { User, UserRoles } from '../database/entities';
import { CreateUserDto } from '../users/dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  state: string;
  roles: UserRoles[];
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger('Auth');

  constructor(
    private readonly usersService: UsersService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async signIn(userEmail: string, userPassword: string): Promise<AuthResponse> {
    if (!userEmail || !userPassword) {
      throw new BadRequestException();
    }
    const user = await this.usersService.findOneWithPasskey({
      email: userEmail,
    });
    if (!user) throw new UnauthorizedException('Invalid login credentials');
    if (!bcrypt.compareSync(userPassword, user.passkey)) {
      throw new UnauthorizedException('Invalid login credentials');
    }
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      state: user.state,
    };
    return this.generateTokens(payload);
  }

  async signUp(userDetails: CreateUserDto): Promise<AuthResponse> {
    userDetails.password = await hashPassword(userDetails.password);
    const user: User = await this.usersService.createUser(userDetails);
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      state: user.state,
    };
    return this.generateTokens(payload);
  }

  async refresh(userId: string, refreshToken: string): Promise<AuthResponse> {
    const user = await this.usersService.findOneWithRefreshToken(userId);
    if (!user?.refresh_token_hash) throw new UnauthorizedException();

    const isValid = await bcrypt.compare(
      refreshToken + 'token',
      user.refresh_token_hash,
    );
    if (!isValid) throw new UnauthorizedException();

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      state: user.state,
    };

    return this.generateTokens(payload);
  }

  async signOut(userId: string): Promise<void> {
    await this.usersService.clearRefreshToken(userId);
  }

  private async generateTokens(payload: JwtPayload): Promise<AuthResponse> {
    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync<JwtPayload>(payload, {
        secret: this.config.get<string>('JWT_SECRET'),
        expiresIn: this.config.get('JWT_EXPIRES_IN'),
      }),
      this.jwtService.signAsync<JwtPayload>(payload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN'),
      }),
    ]);
    const hashedRefreshToken = await bcrypt.hash(refresh_token + 'token', 12);
    await this.usersService.updateRefreshToken(payload.sub, hashedRefreshToken);
    return { access_token, refresh_token };
  }
}

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}
