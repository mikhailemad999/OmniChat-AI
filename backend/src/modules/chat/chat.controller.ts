import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  Sse,
  MessageEvent,
} from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { ChatService } from './chat.service';
import { ChatRequestDto } from './dto/chat-request.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Post('stream/:conversationId')
  async streamChat(
    @CurrentUser() user: any,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body() chatRequest: ChatRequestDto,
  ) {
    const subject = new Subject<MessageEvent>();

    // Check rate limit
    const allowed = await this.chatService.checkRateLimit(user.sub);
    if (!allowed) {
      subject.error({ data: { error: 'Rate limit exceeded' } });
      return subject.asObservable();
    }

    // Start streaming
    (async () => {
      try {
        for await (const chunk of this.chatService.streamResponse(
          user.sub,
          conversationId,
          chatRequest,
        )) {
          subject.next({ data: { type: 'token', content: chunk } });
        }
        subject.next({ data: { type: 'done' } });
        subject.complete();
      } catch (error) {
        subject.next({ data: { type: 'error', error: error.message } });
        subject.complete();
      }
    })();

    return subject.asObservable();
  }

  @Post(':conversationId')
  async sendMessage(
    @CurrentUser() user: any,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body() chatRequest: ChatRequestDto,
  ) {
    return this.chatService.sendMessage(user.sub, conversationId, chatRequest);
  }

  @Get(':conversationId/messages')
  async getMessages(
    @CurrentUser() user: any,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.chatService.getMessages(user.sub, conversationId, {
      page: page || 1,
      limit: limit || 50,
    });
  }
}
