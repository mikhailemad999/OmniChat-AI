import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Plugin } from '../../database/entities/plugin.entity';
import { ToolRegistry } from '../../ai/tools/tool-registry';
import { calculatorTool } from '../../ai/tools/builtin/calculator.tool';

@Injectable()
export class PluginsService implements OnModuleInit {
  private readonly logger = new Logger(PluginsService.name);

  constructor(
    @InjectRepository(Plugin)
    private pluginsRepository: Repository<Plugin>,
    private toolRegistry: ToolRegistry,
  ) {}

  async onModuleInit() {
    await this.registerBuiltInTools();
  }

  private async registerBuiltInTools() {
    // Register built-in calculator tool
    this.toolRegistry.registerTool(calculatorTool);

    this.logger.log('Built-in tools registered');
  }

  async findAll() {
    return this.pluginsRepository.find({
      order: { name: 'ASC' },
    });
  }

  async findActive() {
    return this.pluginsRepository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findById(id: string) {
    return this.pluginsRepository.findOne({ where: { id } });
  }

  async executePlugin(name: string, params: any) {
    const result = await this.toolRegistry.executeTool(name, params);
    return result;
  }

  async getAvailableTools() {
    return this.toolRegistry.getToolDefinitions();
  }
}
