import { IsBoolean, IsDateString, IsOptional, IsString } from 'class-validator';

export class UpdatePollDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsDateString() expiresAt?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
