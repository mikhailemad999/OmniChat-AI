import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('conversations/:conversationId/messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  @Post()
  async create(
    @CurrentUser() user: any,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body() createDto: CreateMessageDto,
  ) {
    return this.messagesService.create(conversationId, user.sub, createDto);
  }

  @Get()
  async findAll(
    @CurrentUser() user: any,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.messagesService.findByConversation(
      conversationId,
      user.sub,
      { page: page || 1, limit: limit || 50 },
    );
  }

  @Get('stats')
  async getStats(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
  ) {
    return this.messagesService.getStats(conversationId);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.messagesService.remove(id, user.sub);
    return { message: 'Message deleted successfully' };
  }
}
