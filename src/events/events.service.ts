import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Event } from './entities/event.entity.js';
import { CreateEventDto } from './dto/create-event.dto.js';
 import { RulesService } from '../rules/rules.service.js';
import { IncidentsService } from '../incident/incidents.service.js';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @InjectRepository(Event)
    private readonly eventRepository: Repository<Event>,
    @InjectQueue('notifications')
    private readonly notificationQueue: Queue,
     private readonly rulesService: RulesService,
     private readonly incidentsService: IncidentsService,
  ) {}

  async ingestEvent(dto: CreateEventDto) {
    // 1. Conflict-safe atomic insert (compiles to ON CONFLICT (event_id) DO NOTHING)
    const insertResult = await this.eventRepository
      .createQueryBuilder()
      .insert()
      .into(Event)
      .values({
        eventId: dto.eventId,
        service: dto.service,
        eventType: dto.eventType,
        severity: dto.severity,
        message: dto.message,
        metadata: dto.metadata,
        occurredAt: new Date(dto.occurredAt),
      })
      .orIgnore()
      .returning('id')
      .execute();

    // 2. If raw array is empty, the ON CONFLICT triggered -> Duplicate event
    const isInserted = insertResult.raw && insertResult.raw.length > 0;

    if (!isInserted) {
      this.logger.warn(`Duplicate event ignored: ${dto.eventId}`);
      return {
        isDuplicate: true,
        eventId: dto.eventId,
      };
    }

    // 3. New event saved -> Evaluate matching rules & trigger incidents/notifications
    await this.processRulesAndNotifications(dto);

    return {
      isDuplicate: false,
      eventId: dto.eventId,
      service: dto.service,
      eventType: dto.eventType,
    };
  }

 private async processRulesAndNotifications(dto: CreateEventDto): Promise<void> {
    // Step 6: Find enabled rules matching dto.service and dto.eventType
    const matchingRules = await this.rulesService.findEnabledRules(
      dto.service,
      dto.eventType,
    );

    // Step 7 & 8 & 9: Evaluate each rule, create/attach incident, and enqueue BullMQ alert
    for (const rule of matchingRules) {
      await this.incidentsService.evaluateAndTriggerIncident(rule, dto);
    }
  }
}