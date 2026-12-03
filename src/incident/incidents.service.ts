import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, MoreThan, IsNull } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Incident, IncidentStatus } from './entities/incident.entity.js';
import { Event } from '../events/entities/event.entity.js';
import { Rule } from '../rules/entities/rule.entity.js';
import { QueryIncidentsDto } from './dto/query-incidents.dto.js';
import { CreateEventDto } from '../events/dto/create-event.dto.js';

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(Incident)
    private readonly incidentRepo: Repository<Incident>,
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
    @InjectQueue('notification')
    private readonly notificationQueue: Queue,
  ) {}

  // API 5: GET /api/incidents
  async findAll(query: QueryIncidentsDto) {
    const { status, severity, page = 1, limit = 10 } = query;

    const qb = this.incidentRepo
      .createQueryBuilder('incident')
      .leftJoin('incident.events', 'event')
      .addSelect('COUNT(event.id)', 'eventCount')
      .groupBy('incident.id')
      .orderBy('incident.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (status) {
      qb.andWhere('incident.status = :status', { status });
    }

    if (severity) {
      qb.andWhere('incident.severity = :severity', { severity });
    }

    const [incidents, total] = await qb.getManyAndCount();

    return {
      success: true,
      data: incidents.map((inc: any) => ({
        id: inc.id,
        incidentId: inc.incidentId,
        service: inc.service,
        severity: inc.severity,
        status: inc.status,
        ruleId: inc.ruleId,
        eventCount: inc.eventCount ?? 0,
        createdAt: inc.createdAt.toISOString(),
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // API 6: GET /api/incidents/:id
  async findOne(id: number) {
    const incident = await this.incidentRepo.findOne({
      where: { id },
      relations: {
        rule: true,
        events: true,
      },
      order: {
        events: {
          occurredAt: 'ASC',
        },
      },
    });

    if (!incident) {
      throw new NotFoundException(`Incident with ID ${id} not found`);
    }

    return {
      success: true,
      data: {
        id: incident.id,
        incidentId: incident.incidentId,
        service: incident.service,
        severity: incident.severity,
        status: incident.status,
        rule: {
          id: incident.rule.id,
          eventType: incident.rule.eventType,
          thresholdCount: incident.rule.thresholdCount,
          timeWindowSeconds: incident.rule.timeWindowSeconds,
        },
        events: incident.events.map((evt) => ({
          eventId: evt.eventId,
          message: evt.message,
          occurredAt: evt.occurredAt.toISOString(),
        })),
        createdAt: incident.createdAt.toISOString(),
        acknowledgedAt: incident.acknowledgedAt
          ? incident.acknowledgedAt.toISOString()
          : null,
        resolvedAt: incident.resolvedAt
          ? incident.resolvedAt.toISOString()
          : null,
      },
    };
  }

  // API 7: PATCH /api/incidents/:id/acknowledge
  async acknowledge(id: number, userId: string) {
    const incident = await this.incidentRepo.findOne({ where: { id } });

    if (!incident) {
      throw new NotFoundException(`Incident with ID ${id} not found`);
    }

    if (incident.status === IncidentStatus.RESOLVED) {
      throw new ConflictException(
        'Cannot acknowledge an incident that is already RESOLVED',
      );
    }

    if (incident.status === IncidentStatus.ACKNOWLEDGED) {
      throw new ConflictException('Incident is already ACKNOWLEDGED');
    }

    incident.status = IncidentStatus.ACKNOWLEDGED;
    incident.acknowledgedAt = new Date();
    incident.acknowledgedBy = userId;

    const updated = await this.incidentRepo.save(incident);

    return {
      success: true,
      message: 'Incident acknowledged successfully',
      data: {
        incidentId: updated.incidentId,
        status: updated.status,
        acknowledgedAt: updated.acknowledgedAt!.toISOString(),
      },
    };
  }

  // API 8: PATCH /api/incidents/:id/resolve
  async resolve(id: number, userId: string) {
    const incident = await this.incidentRepo.findOne({ where: { id } });

    if (!incident) {
      throw new NotFoundException(`Incident with ID ${id} not found`);
    }

    if (incident.status === IncidentStatus.RESOLVED) {
      throw new ConflictException('Incident is already RESOLVED');
    }

    incident.status = IncidentStatus.RESOLVED;
    incident.resolvedAt = new Date();
    incident.resolvedBy = userId;

    const updated = await this.incidentRepo.save(incident);

    return {
      success: true,
      message: 'Incident resolved successfully',
      data: {
        incidentId: updated.incidentId,
        status: updated.status,
        resolvedAt: updated.resolvedAt!.toISOString(),
      },
    };
  }

  /**
   * Called by the Rule Evaluation Engine when a new event arrives.
   * Enforces:
   * 1. No duplicate OPEN/ACKNOWLEDGED incidents for (ruleId, service).
   * 2. Associates additional matching events to an active incident.
   * 3. Only counts unassociated events occurring AFTER the last RESOLVED incident.
   */
async evaluateAndTriggerIncident(rule: Rule, dto: CreateEventDto) {
    const service = dto.service;
    const referenceTime = dto.occurredAt ? new Date(dto.occurredAt) : new Date();
    const windowStart = new Date(
      referenceTime.getTime() - rule.timeWindowSeconds * 1000,
    );

    // 1. Check if an active incident (OPEN or ACKNOWLEDGED) already exists
    const activeIncident = await this.incidentRepo.findOne({
      where: {
        ruleId: rule.id,
        service,
        status: In([IncidentStatus.OPEN, IncidentStatus.ACKNOWLEDGED]),
      },
    });

    if (activeIncident) {
      // Attach newly arrived unlinked matching events to the existing active incident
      await this.eventRepo.update(
        {
          service,
          eventType: rule.eventType,
          incidentId: IsNull(),
          occurredAt: MoreThan(windowStart),
        },
        { incidentId: activeIncident.id },
      );
      return activeIncident;
    }

    // 2. Find most recently RESOLVED incident so old pre-resolution events don't re-trigger
    const lastResolved = await this.incidentRepo.findOne({
      where: {
        ruleId: rule.id,
        service,
        status: IncidentStatus.RESOLVED,
      },
      order: { resolvedAt: 'DESC' },
    });

    const effectiveStart =
      lastResolved?.resolvedAt && lastResolved.resolvedAt > windowStart
        ? lastResolved.resolvedAt
        : windowStart;

    // 3. Count & fetch unlinked matching events within the effective window
    const matchingEvents = await this.eventRepo.find({
      where: {
        service,
        eventType: rule.eventType,
        incidentId: IsNull(),
        occurredAt: MoreThan(effectiveStart),
      },
      order: { occurredAt: 'ASC' },
    });

    if (matchingEvents.length < rule.thresholdCount) {
      return null;
    }

    // 4. Create new incident (protected against race conditions by unique_active_incident index)
    try {
      const incidentCode = await this.generateIncidentCode();
      const newIncident = this.incidentRepo.create({
        incidentId: incidentCode,
        service,
        severity: dto.severity,
        status: IncidentStatus.OPEN,
        ruleId: rule.id,
      });

      const savedIncident = await this.incidentRepo.save(newIncident);

      // Associate all triggering events with this incident
      const eventIds = matchingEvents.map((e) => e.id);
      await this.eventRepo.update(
        { id: In(eventIds) },
        { incidentId: savedIncident.id },
      );

      // 5. Enqueue async notification job in BullMQ ONLY when a new incident is created
      await this.notificationQueue.add(
        'send-incident-alert',
        {
          incidentId: savedIncident.incidentId,
          dbId: savedIncident.id,
          service: savedIncident.service,
          severity: savedIncident.severity,
          eventCount: matchingEvents.length,
        },
        {
          jobId: `incident-alert-${savedIncident.incidentId}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
        },
      );

      return savedIncident;
    } catch (error: any) {
      if (error.code === '23505') {
        const concurrentIncident = await this.incidentRepo.findOne({
          where: {
            ruleId: rule.id,
            service,
            status: In([IncidentStatus.OPEN, IncidentStatus.ACKNOWLEDGED]),
          },
        });
        if (concurrentIncident) {
          const eventIds = matchingEvents.map((e) => e.id);
          await this.eventRepo.update(
            { id: In(eventIds) },
            { incidentId: concurrentIncident.id },
          );
        }
        return concurrentIncident;
      }
      throw error;
    }
  }
  private async generateIncidentCode(): Promise<string> {
    const lastIncident = await this.incidentRepo.findOne({
      where: {},
      order: { id: 'DESC' },
    });
    const nextNumber = lastIncident ? 1000 + lastIncident.id + 1 : 1001;
    return `INC-${nextNumber}`;
  }
}