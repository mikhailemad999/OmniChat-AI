import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ConversationsController {
  constructor(private conversationsService: ConversationsService) {}

  @Post()
  async create(
    @CurrentUser() user: any,
    @Body() createDto: CreateConversationDto,
  ) {
    return this.conversationsService.create(user.sub, createDto);
  }

  @Get()
  async findAll(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
  ) {
    return this.conversationsService.findAll(user.sub, {
      page: page || 1,
      limit: limit || 20,
      search,
    });
  }

  @Get('stats')
  async getStats(@CurrentUser() user: any) {
    return this.conversationsService.getStats(user.sub);
  }

  @Get('search')
  async search(
    @CurrentUser() user: any,
    @Query('q') query: string,
    @Query('limit') limit?: number,
  ) {
    return this.conversationsService.search(user.sub, query, limit);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.conversationsService.findById(id, user.sub);
  }

  @Put(':id')
  async update(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateConversationDto,
  ) {
    return this.conversationsService.update(id, user.sub, updateDto);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.conversationsService.remove(id, user.sub);
    return { message: 'Conversation deleted successfully' };
  }

  @Post(':id/pin')
  async togglePin(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.conversationsService.togglePin(id, user.sub);
  }

  @Post(':id/archive')
  async toggleArchive(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.conversationsService.toggleArchive(id, user.sub);
  }
}
