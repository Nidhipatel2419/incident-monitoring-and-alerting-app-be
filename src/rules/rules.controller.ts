import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { RulesService } from './rules.service.js';
import { CreateRuleDto } from './dto/create-rule.dto.js';
import { UpdateRuleDto } from './dto/update-rule.dto.js';

@Controller('rules')
export class RulesController {
  constructor(private readonly rulesService: RulesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createRuleDto: CreateRuleDto) {
    const rule = await this.rulesService.create(createRuleDto);
    return {
      success: true,
      message: 'Rule created successfully',
      data: rule,
    };
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll() {
    const rules = await this.rulesService.findAll();
    return {
      success: true,
      data: rules,
    };
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateRuleDto: UpdateRuleDto,
  ) {
    const updatedRule = await this.rulesService.update(id, updateRuleDto);
    return {
      success: true,
      message: 'Rule updated successfully',
      data: updatedRule,
    };
  }
}