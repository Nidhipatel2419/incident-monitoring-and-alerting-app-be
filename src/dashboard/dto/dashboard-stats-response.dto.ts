export interface EventsBySeverityDto {
  CRITICAL: number;
  HIGH: number;
  WARNING: number;
  INFO: number;
}

export interface FailingServiceDto {
  service: string;
  failureCount: number;
}

export interface RecentIncidentDto {
  incidentId: string;
  service: string;
  severity: string;
  status: string;
  createdAt: Date | string;
}

export interface DashboardStatsDataDto {
  totalEvents: number;
  eventsBySeverity: EventsBySeverityDto;
  activeIncidents: number;
  resolvedIncidents: number;
  mostFrequentlyFailingService: FailingServiceDto | null;
  recentIncidents: RecentIncidentDto[];
}

export interface DashboardStatsResponseDto {
  success: boolean;
  message: string;
  data: DashboardStatsDataDto;
}