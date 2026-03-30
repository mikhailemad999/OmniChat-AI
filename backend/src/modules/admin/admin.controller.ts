import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { SystemPromptDto } from './dto/system-prompt.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  // User Management
  @Get('users')
  async getUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return this.adminService.getUsers({ page, limit, search, role });
  }

  @Get('users/:id')
  async getUserById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserById(id);
  }

  @Put('users/:id')
  async updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: any,
  ) {
    return this.adminService.updateUser(id, data);
  }

  @Delete('users/:id')
  async deleteUser(@Param('id', ParseUUIDPipe) id: string) {
    await this.adminService.deleteUser(id);
    return { message: 'User deleted successfully' };
  }

  // Statistics
  @Get('stats')
  async getStats() {
    return this.adminService.getStats();
  }

  // Conversations
  @Get('conversations')
  async getConversations(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('userId') userId?: string,
  ) {
    return this.adminService.getConversations({ page, limit, userId });
  }

  // Logs
  @Get('logs')
  async getLogs(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('userId') userId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.adminService.getLogs({
      page,
      limit,
      userId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }

  // System Prompt
  @Get('system-prompt')
  async getSystemPrompt() {
    return this.adminService.getSystemPrompt();
  }

  @Put('system-prompt')
  async updateSystemPrompt(@Body() dto: SystemPromptDto) {
    return this.adminService.updateSystemPrompt(dto.prompt);
  }

  // Plugins
  @Get('plugins')
  async getPlugins() {
    return this.adminService.getPlugins();
  }

  @Put('plugins/:id')
  async updatePlugin(@Param('id', ParseUUIDPipe) id: string, @Body() data: any) {
    return this.adminService.updatePlugin(id, data);
  }

  // Analytics
  @Get('analytics')
  async getAnalytics(@Query('days') days?: number) {
    return this.adminService.getUsageAnalytics(days || 30);
  }
}
