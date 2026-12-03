import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Rule } from '../../rules/entities/rule.entity.js';
import { Event } from '../../events/entities/event.entity.js';

export enum IncidentStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
}

@Entity('incidents')
@Index('unique_active_incident', ['ruleId', 'service'], {
  unique: true,
  where: `"status" IN ('OPEN', 'ACKNOWLEDGED')`,
})
export class Incident {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'incident_id', unique: true })
  incidentId: string; // e.g., INC-1001

  @Column()
  service: string;

  @Column()
  severity: string; // e.g., CRITICAL, HIGH, MEDIUM, LOW

  @Column({
    type: 'enum',
    enum: IncidentStatus,
    default: IncidentStatus.OPEN,
  })
  status: IncidentStatus;

  @Column({ name: 'rule_id' })
  ruleId: number;

  @ManyToOne(() => Rule, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'rule_id' })
  rule: Rule;

  @OneToMany(() => Event, (event) => event.incident)
  events: Event[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'acknowledged_by', type: 'varchar', nullable: true })
  acknowledgedBy: string | null;

  @Column({ name: 'acknowledged_at', type: 'timestamptz', nullable: true })
  acknowledgedAt: Date | null;

  @Column({ name: 'resolved_by', type: 'varchar', nullable: true })
  resolvedBy: string | null;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;
}