import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';

// Config
import configuration from './config/configuration';
import { validate } from './config/env.validation';

// Database
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';

// Modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { MessagesModule } from './modules/messages/messages.module';
import { ChatModule } from './modules/chat/chat.module';
import { FilesModule } from './modules/files/files.module';
import { EmbeddingsModule } from './modules/embeddings/embeddings.module';
import { MemoryModule } from './modules/memory/memory.module';
import { PluginsModule } from './modules/plugins/plugins.module';
import { AdminModule } from './modules/admin/admin.module';
import { ExportModule } from './modules/export/export.module';

// AI
import { AIModule } from './ai/ai.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    // Database
    DatabaseModule,
    RedisModule,

    // Feature modules
    AuthModule,
    UsersModule,
    ConversationsModule,
    MessagesModule,
    ChatModule,
    FilesModule,
    EmbeddingsModule,
    MemoryModule,
    PluginsModule,
    AdminModule,
    ExportModule,

    // AI
    AIModule,
  ],
})
export class AppModule {}
