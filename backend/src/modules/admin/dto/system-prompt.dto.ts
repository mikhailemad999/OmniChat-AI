import { IsString, MaxLength } from 'class-validator';

export class SystemPromptDto {
  @IsString()
  @MaxLength(10000)
  prompt: string;
}
