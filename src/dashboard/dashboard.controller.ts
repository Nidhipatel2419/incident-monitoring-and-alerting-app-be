import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { DashboardService } from './dashboardService.js';
import { DashboardStatsResponseDto } from './dto/dashboard-stats-response.dto.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @HttpCode(HttpStatus.OK)
  async getDashboardStats(): Promise<DashboardStatsResponseDto> {
    const data = await this.dashboardService.getDashboardStats();

    return {
      success: true,
      message: 'Dashboard statistics fetched successfully',
      data,
    };
  }
}