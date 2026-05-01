import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { BaseEntity } from './base.entity';

export const VotingStates = ['lagos', 'abuja', 'enugu'] as const;
export type VotingStatesTypes = (typeof VotingStates)[number];

export enum UserRoles {
  ADMIN = 'admin',
  USER = 'user',
  CANDIDATE = 'candidate',
}

@Entity('users')
export class User extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ update: false, type: 'string' })
  name: string;

  @Column('string', { unique: true, length: 255 })
  email: string;

  @Column({ type: 'enum', enum: VotingStates })
  state: VotingStatesTypes;

  @Column({ select: false })
  passkey: string;

  @Column({ select: false, nullable: true })
  refresh_token_hash: string;

  @Column({
    type: 'enum',
    enum: UserRoles,
    select: false,
    default: UserRoles.USER,
  })
  roles: UserRoles;

  @Column({ nullable: true, type: 'string', select: false })
  authorized_by: string | null;

  @Column({ type: 'timestamptz', nullable: true, select: false })
  authorized_at: Date | null;
}
