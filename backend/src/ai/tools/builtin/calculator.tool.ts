import { ToolDefinition } from '../interfaces/tool.interface';

export const calculatorTool: ToolDefinition = {
  name: 'calculator',
  description: 'Perform mathematical calculations. Supports basic arithmetic (+, -, *, /), parentheses, and common math functions.',
  parameters: {
    type: 'object',
    properties: {
      expression: {
        type: 'string',
        description: 'The mathematical expression to evaluate. Example: "2 + 3 * 4" or "sqrt(16)"',
      },
    },
    required: ['expression'],
  },
  async execute(params: { expression: string }) {
    try {
      // Safe math evaluation without eval()
      const result = safeEvaluate(params.expression);
      return {
        expression: params.expression,
        result: result,
        type: typeof result === 'number' ? 'number' : 'string',
      };
    } catch (error) {
      throw new Error(`Calculation error: ${error.message}`);
    }
  },
};

function safeEvaluate(expression: string): number | string {
  // Remove whitespace
  expression = expression.replace(/\s/g, '');

  // Validate characters
  if (!/^[0-9+\-*/().^sqrt\s]+$/.test(expression)) {
    throw new Error('Invalid characters in expression');
  }

  // Replace ^ with **
  expression = expression.replace(/\^/g, '**');

  // Handle sqrt function
  expression = expression.replace(/sqrt\(([^)]+)\)/g, 'Math.sqrt($1)');

  // Basic validation
  if (/(\*\*|\/\/){2,}/.test(expression)) {
    throw new Error('Invalid operator sequence');
  }

  // Evaluate
  try {
    const result = Function(`"use strict"; return (${expression})`)();
    if (typeof result !== 'number' || !isFinite(result)) {
      throw new Error('Invalid result');
    }
    return result;
  } catch (e) {
    throw new Error('Could not evaluate expression');
  }
}
