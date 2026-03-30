import { IsString, IsObject } from 'class-validator';

export class ExecutePluginDto {
  @IsString()
  name: string;

  @IsObject()
  params: Record<string, any>;
}
