import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { PluginsService } from './plugins.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExecutePluginDto } from './dto/execute-plugin.dto';

@Controller('plugins')
@UseGuards(JwtAuthGuard)
export class PluginsController {
  constructor(private pluginsService: PluginsService) {}

  @Get()
  async findAll() {
    return this.pluginsService.findAll();
  }

  @Get('available')
  async getAvailableTools() {
    return this.pluginsService.getAvailableTools();
  }

  @Post('execute')
  async execute(@Body() dto: ExecutePluginDto) {
    return this.pluginsService.executePlugin(dto.name, dto.params);
  }
}
