import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User } from '../../database/entities/user.entity';
import { Conversation } from '../../database/entities/conversation.entity';
import { Message } from '../../database/entities/message.entity';
import { ApiLog } from '../../database/entities/api-log.entity';
import { Plugin } from '../../database/entities/plugin.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Conversation, Message, ApiLog, Plugin]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
