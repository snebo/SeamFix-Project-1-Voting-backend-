import { IsEmail, IsEnum, IsNotEmpty } from 'class-validator';
import { VotingStates } from '../../common/types/voting-states.types';

export class CreateUserDto {
  @IsNotEmpty()
  firstName: string;

  @IsNotEmpty()
  lastName: string;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsEnum(VotingStates, { message: 'please use one fot he valid 36 states' })
  state: string;

  @IsNotEmpty()
  password: string;
}
