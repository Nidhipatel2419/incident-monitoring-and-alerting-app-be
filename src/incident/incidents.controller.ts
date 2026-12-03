import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { IncidentsService } from './incidents.service.js';
import { QueryIncidentsDto } from './dto/query-incidents.dto.js';

@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  // API 5: GET /api/incidents
  @Get()
  async getAllIncidents(@Query() query: QueryIncidentsDto) {
    return this.incidentsService.findAll(query);
  }

  // API 6: GET /api/incidents/:id
  @Get(':id')
  async getIncidentById(@Param('id', ParseIntPipe) id: number) {
    return this.incidentsService.findOne(id);
  }

  // API 7: PATCH /api/incidents/:id/acknowledge
  @Patch(':id/acknowledge')
  async acknowledgeIncident(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const userId =
      req.user?.id ||
      req.user?.sub ||
      req.headers?.['x-user-id'] ||
      'system';
    return this.incidentsService.acknowledge(id, String(userId));
  }

  // API 8: PATCH /api/incidents/:id/resolve
  @Patch(':id/resolve')
  async resolveIncident(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const userId =
      req.user?.id ||
      req.user?.sub ||
      req.headers?.['x-user-id'] ||
      'system';
    return this.incidentsService.resolve(id, String(userId));
  }
}