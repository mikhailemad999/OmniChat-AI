import { IsString, IsOptional, IsArray, IsUUID } from 'class-validator';

export class ChatRequestDto {
  @IsString()
  message: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  attachments?: string[];

  @IsOptional()
  useRag?: boolean;
}
