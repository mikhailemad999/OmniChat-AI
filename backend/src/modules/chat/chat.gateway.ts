import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import { ChatRequestDto } from './dto/chat-request.dto';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: 'chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);
  private connectedClients: Map<string, Socket> = new Map();

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private chatService: ChatService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth.token ||
        client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('jwt.secret'),
      });

      client.data.userId = payload.sub;
      this.connectedClients.set(payload.sub, client);

      this.logger.log(`Client connected: ${payload.sub}`);
    } catch (error) {
      this.logger.error('Connection error:', error.message);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    if (client.data.userId) {
      this.connectedClients.delete(client.data.userId);
      this.logger.log(`Client disconnected: ${client.data.userId}`);
    }
  }

  @SubscribeMessage('chat:stream')
  async handleStreamChat(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      conversationId: string;
      message: string;
      attachments?: string[];
      useRag?: boolean;
    },
  ) {
    const userId = client.data.userId;
    if (!userId) {
      client.emit('chat:error', { error: 'Unauthorized' });
      return;
    }

    try {
      // Check rate limit
      const allowed = await this.chatService.checkRateLimit(userId);
      if (!allowed) {
        client.emit('chat:error', { error: 'Rate limit exceeded' });
        return;
      }

      client.emit('chat:start');

      for await (const chunk of this.chatService.streamResponse(
        userId,
        data.conversationId,
        {
          message: data.message,
          attachments: data.attachments,
          useRag: data.useRag,
        },
      )) {
        client.emit('chat:token', { content: chunk });
      }

      client.emit('chat:done');
    } catch (error) {
      this.logger.error('Stream error:', error);
      client.emit('chat:error', { error: error.message });
    }
  }

  @SubscribeMessage('chat:join')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.join(`conversation:${data.conversationId}`);
    this.logger.log(
      `Client ${client.data.userId} joined conversation ${data.conversationId}`,
    );
  }

  @SubscribeMessage('chat:leave')
  handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.leave(`conversation:${data.conversationId}`);
    this.logger.log(
      `Client ${client.data.userId} left conversation ${data.conversationId}`,
    );
  }
}
