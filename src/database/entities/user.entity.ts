import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { BaseEntity } from './base.entity';

export const VotingStates = {
  LAGOS: 'lagos',
  ABUJA: 'abuja',
  ENUGU: 'enugu',
} as const;
export type VotingStatesTypes =
  (typeof VotingStates)[keyof typeof VotingStates];

export enum UserRoles {
  ADMIN = 'admin',
  USER = 'user',
  CANDIDATE = 'candidate',
}

@Entity('users')
export class User extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ update: false })
  name: string;

  @Column({ unique: true, length: 255 })
  email: string;

  @Column({ type: 'enum', enum: VotingStates })
  state: VotingStatesTypes;

  @Column({ select: false })
  passkey: string;

  @Column({ select: false, nullable: true })
  refresh_token_hash: string;

  @Column({
    type: 'simple-array',
    select: false,
    default: UserRoles.USER,
  })
  roles: UserRoles[];

  @Column({ nullable: true, select: false })
  authorized_by: string;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  authorized_at: Date | null;
}
