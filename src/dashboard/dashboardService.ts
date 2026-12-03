import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  DashboardStatsDataDto,
  EventsBySeverityDto,
  RecentIncidentDto,
} from './dto/dashboard-stats-response.dto.js';

const FAILURE_EVENT_TYPES = [
  'PAYMENT_FAILURE',
  'LOGIN_FAILURE',
  'HIGH_LATENCY',
];

@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  async getDashboardStats(): Promise<DashboardStatsDataDto> {
    const [
      totalEventsRes,
      severityRes,
      incidentStatusRes,
      topFailingServiceRes,
      recentIncidentsRes,
    ] = await Promise.all([
      // A. Total number of events received
      this.dataSource.query<Array<{ total: number }>>(
        `SELECT COUNT(*)::int AS total FROM events`,
      ),

      // B. Event count grouped by severity
      this.dataSource.query<Array<{ severity: string; total: number }>>(
        `SELECT severity, COUNT(*)::int AS total FROM events GROUP BY severity`,
      ),

      // C & D. Active (OPEN, ACKNOWLEDGED) and Resolved incidents
      this.dataSource.query<
        Array<{ active_incidents: number; resolved_incidents: number }>
      >(
        `
        SELECT
          COUNT(*) FILTER (WHERE status IN ('OPEN', 'ACKNOWLEDGED'))::int AS active_incidents,
          COUNT(*) FILTER (WHERE status = 'RESOLVED')::int AS resolved_incidents
        FROM incidents
        `,
      ),

      // E. Most frequently failing service
      this.dataSource.query<Array<{ service: string; failure_count: number }>>(
        `
        SELECT service, COUNT(*)::int AS failure_count
        FROM events
        WHERE event_type = ANY($1::text[])
        GROUP BY service
        ORDER BY failure_count DESC
        LIMIT 1
        `,
        [FAILURE_EVENT_TYPES],
      ),

      // F. Latest 10 incidents
      this.dataSource.query<RecentIncidentDto[]>(
        `
        SELECT
          incident_id AS "incidentId",
          service,
          severity,
          status,
          created_at AS "createdAt"
        FROM incidents
        ORDER BY created_at DESC
        LIMIT 10
        `,
      ),
    ]);

    const eventsBySeverity: EventsBySeverityDto = {
      CRITICAL: 0,
      HIGH: 0,
      WARNING: 0,
      INFO: 0,
    };

    for (const row of severityRes) {
      if (row.severity in eventsBySeverity) {
        eventsBySeverity[row.severity as keyof EventsBySeverityDto] = row.total;
      }
    }

    const topService = topFailingServiceRes[0];

    return {
      totalEvents: totalEventsRes[0]?.total ?? 0,
      eventsBySeverity,
      activeIncidents: incidentStatusRes[0]?.active_incidents ?? 0,
      resolvedIncidents: incidentStatusRes[0]?.resolved_incidents ?? 0,
      mostFrequentlyFailingService: topService
        ? {
            service: topService.service,
            failureCount: topService.failure_count,
          }
        : null,
      recentIncidents: recentIncidentsRes,
    };
  }
}