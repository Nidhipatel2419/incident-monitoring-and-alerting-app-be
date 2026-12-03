import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsObject,
  IsOptional,
  IsISO8601,
} from 'class-validator';
import { EventSeverity } from '../entities/event.entity.js';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty({ message: 'eventId should not be empty' })
  eventId: string;

  @IsString()
  @IsNotEmpty({ message: 'service should not be empty' })
  service: string;

  @IsString({ message: 'eventType must be a string' })
  @IsNotEmpty({ message: 'eventType should not be empty' })
  eventType: string;

  @IsEnum(EventSeverity, { message: 'severity must be a valid severity' })
  severity: EventSeverity;

  @IsString()
  @IsNotEmpty({ message: 'message should not be empty' })
  message: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @IsISO8601({}, { message: 'occurredAt must be a valid ISO 8601 date string' })
  @IsNotEmpty()
  occurredAt: string;
}