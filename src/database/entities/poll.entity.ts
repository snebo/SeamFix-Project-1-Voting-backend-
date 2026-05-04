import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { BaseEntity } from './base.entity';
import { Vote } from './vote.entity';
import { PollOption } from './poll-options.entity';
import {
  VotingStates,
  type VotingStatesTypes,
} from '../../common/types/voting-states.types';

@Entity('polls')
export class Poll extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'enum', enum: VotingStates })
  state: VotingStatesTypes;

  @Column({ type: 'timestamptz', nullable: false })
  expiresAt: Date;

  @Column('uuid')
  createdBy: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false, select: false })
  deleted: boolean;

  @Column({ select: false, nullable: true, type: 'uuid' })
  deletedBy: string | null;

  @OneToMany(() => PollOption, (option) => option.poll, { cascade: true })
  options: PollOption[];

  @OneToMany(() => Vote, (vote) => vote.poll)
  votes: Vote[];
}
