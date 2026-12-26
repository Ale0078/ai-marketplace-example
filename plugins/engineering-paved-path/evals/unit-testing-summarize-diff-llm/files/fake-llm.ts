import type { LLMProvider, StructuredRequest, StructuredResult } from './llm.js';

export class FakeLLMProvider implements LLMProvider {
  readonly id = 'fake';
  readonly calls: StructuredRequest<unknown>[] = [];

  constructor(private options: { structured: unknown }) {}

  async completeStructured<T>(request: StructuredRequest<T>): Promise<StructuredResult<T>> {
    this.calls.push(request as StructuredRequest<unknown>);
    const parsed = request.schema.safeParse(this.options.structured);
    if (!parsed.success) throw new Error(`fixture failed schema ${request.schemaName}`);
    return { data: parsed.data, model: request.model, tokensIn: 10, tokensOut: 5 };
  }
}
