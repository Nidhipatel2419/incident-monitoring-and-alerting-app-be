import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Incident } from '../../incident/entities/incident.entity.js';
export enum EventSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL',
}

@Entity('events')
@Index(['service', 'eventType', 'occurredAt']) // Optimizes rule time-window queries
export class Event {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'event_id', unique: true })
  eventId: string;

  @Column()
  service: string;

  @Column({ name: 'event_type' })
  eventType: string;

  @Column({
    type: 'enum',
    enum: EventSeverity,
  })
  severity: EventSeverity;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'incident_id', nullable: true })
  incidentId: number | null;

  @ManyToOne(() => Incident, (incident) => incident.events, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'incident_id' })
  incident: Incident | null;
}