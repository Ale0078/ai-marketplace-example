import type { z } from 'zod';

export interface LLMMessage {
  role: 'system' | 'user';
  content: string;
}

export interface StructuredRequest<T> {
  model: string;
  schema: z.ZodType<T>;
  schemaName: string;
  messages: LLMMessage[];
  temperature?: number;
}

export interface StructuredResult<T> {
  data: T;
  model: string;
  tokensIn: number;
  tokensOut: number;
}

export interface LLMProvider {
  readonly id: string;
  completeStructured<T>(request: StructuredRequest<T>): Promise<StructuredResult<T>>;
}
