import {
  Controller,
  Post,
  Body,
  Res,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { EventsService } from './events.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  async create(@Body() createEventDto: CreateEventDto, @Res() res: Response) {
    const result = await this.eventsService.ingestEvent(createEventDto);

    if (result.isDuplicate) {
      return res.status(HttpStatus.OK).json({
        success: true,
        message: 'Event already processed',
        data: {
          eventId: result.eventId,
          duplicate: true,
        },
      });
    }

    return res.status(HttpStatus.CREATED).json({
      success: true,
      message: 'Event received successfully',
      data: {
        eventId: result.eventId,
        service: result.service,
        eventType: result.eventType,
        status: 'PROCESSED',
      },
    });
  }
}