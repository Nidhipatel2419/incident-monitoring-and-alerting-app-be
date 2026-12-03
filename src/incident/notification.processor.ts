import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

@Processor('notification')
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  async process(job: Job<any, any, string>): Promise<void> {
    if (job.name === 'send-incident-alert') {
      const { incidentId, service, severity, eventCount } = job.data;

      this.logger.log(
        `[ALERT] Incident ${incidentId} | Service: ${service} | Severity: ${severity} | Events: ${eventCount}`,
      );

      // Integrate Email (Nodemailer / SES) or Slack webhook here
    }
  }
}