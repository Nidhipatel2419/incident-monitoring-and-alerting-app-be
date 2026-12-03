import {
  IsString,
  IsNotEmpty,
  IsInt,
  Min,
  IsEnum,
  IsBoolean,
  IsOptional,
} from 'class-validator';
import { IncidentSeverity } from '../entities/rule.entity.js';

export class CreateRuleDto {
  @IsString()
  @IsNotEmpty()
  service: string;

  @IsString()
  @IsNotEmpty()
  eventType: string;

  @IsInt()
  @Min(1)
  thresholdCount: number;

  @IsInt()
  @Min(1)
  timeWindowSeconds: number;

  @IsEnum(IncidentSeverity)
  incidentSeverity: IncidentSeverity;

  @IsBoolean()
  @IsOptional()
  enabled?: boolean = true;
}