import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PluginsController } from './plugins.controller';
import { PluginsService } from './plugins.service';
import { Plugin } from '../../database/entities/plugin.entity';
import { ToolRegistry } from '../../ai/tools/tool-registry';

@Module({
  imports: [TypeOrmModule.forFeature([Plugin])],
  controllers: [PluginsController],
  providers: [PluginsService, ToolRegistry],
  exports: [PluginsService],
})
export class PluginsModule {}
