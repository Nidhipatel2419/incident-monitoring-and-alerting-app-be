import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rule } from './entities/rule.entity.js';
import { CreateRuleDto } from './dto/create-rule.dto.js';
import { UpdateRuleDto } from './dto/update-rule.dto.js';

@Injectable()
export class RulesService {
  constructor(
    @InjectRepository(Rule)
    private readonly ruleRepository: Repository<Rule>,
  ) {}

  async create(createRuleDto: CreateRuleDto): Promise<Rule> {
    const rule = this.ruleRepository.create({
      ...createRuleDto,
      enabled: createRuleDto.enabled ?? true,
    });
    return await this.ruleRepository.save(rule);
  }

  async findAll(): Promise<Rule[]> {
    return await this.ruleRepository.find({
      order: { id: 'ASC' },
    });
  }

  async update(id: number, updateRuleDto: UpdateRuleDto): Promise<Rule> {
    const rule = await this.ruleRepository.findOne({ where: { id } });

    if (!rule) {
      throw new NotFoundException(`Rule with ID ${id} not found`);
    }

    const updatedRule = this.ruleRepository.merge(rule, updateRuleDto);
    return await this.ruleRepository.save(updatedRule);
  }

  // Helper method for your Event Processor to fetch only active rules
  async findActiveRules(service: string, eventType: string): Promise<Rule[]> {
    return await this.ruleRepository.find({
      where: {
        service,
        eventType,
        enabled: true,
      },
    });
  }

  async findEnabledRules(service: string, eventType: string): Promise<Rule[]> {
    return this.ruleRepository.find({
      where: [
        { service, eventType, enabled: true },
        // Include global rules if your Rule entity allows service to be null
      ],
    });
  }
}