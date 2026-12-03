import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { Incident } from './entities/incident.entity.js';
import { Event } from '../events/entities/event.entity.js';
import { IncidentsController } from './incidents.controller.js';
import { IncidentsService } from './incidents.service.js';
import { NotificationProcessor } from './notification.processor.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Incident, Event]),
    BullModule.registerQueue({
      name: 'notification',
    }),
  ],
  controllers: [IncidentsController],
  providers: [IncidentsService, NotificationProcessor],
  exports: [IncidentsService],
})
export class IncidentsModule {}