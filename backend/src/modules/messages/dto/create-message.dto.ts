import { IsString, IsEnum, IsOptional, IsObject, IsArray } from 'class-validator';
import { MessageRole } from '../../../database/entities/message.entity';

export class CreateMessageDto {
  @IsEnum(MessageRole)
  role: MessageRole;

  @IsString()
  content: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @IsOptional()
  @IsArray()
  attachments?: any[];
}
