import { Injectable, Logger } from '@nestjs/common';
import { ToolDefinition, ToolResult } from './interfaces/tool.interface';

@Injectable()
export class ToolRegistry {
  private readonly logger = new Logger(ToolRegistry.name);
  private tools: Map<string, ToolDefinition> = new Map();

  registerTool(tool: ToolDefinition): void {
    this.tools.set(tool.name, tool);
    this.logger.log(`Registered tool: ${tool.name}`);
  }

  getTool(name: string): ToolDefinition | undefined {
    return this.tools.get(name);
  }

  getAllTools(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  getToolDefinitions(): Array<{
    type: 'function';
    function: { name: string; description: string; parameters: any };
  }> {
    return this.getAllTools().map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }

  async executeTool(name: string, params: any): Promise<ToolResult> {
    const tool = this.tools.get(name);
    if (!tool) {
      return {
        success: false,
        error: `Tool not found: ${name}`,
      };
    }

    try {
      const result = await tool.execute(params);
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      this.logger.error(`Tool execution error (${name}):`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  hasTools(): boolean {
    return this.tools.size > 0;
  }
}
