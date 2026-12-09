import OpenAI from 'openai';
import * as vscode from 'vscode';
import { describe, expect, it, vi } from 'vitest';
import type { ModelConfig, ProviderConfig } from '../../src/types';

vi.mock('vscode', () => {
  class LanguageModelTextPart {
    constructor(readonly value: string) {}
  }

  class LanguageModelThinkingPart {
    constructor(
      readonly value: string | string[],
      readonly id?: string,
      readonly metadata?: object,
    ) {}
  }

  class LanguageModelToolCallPart {
    constructor(
      readonly callId: string,
      readonly name: string,
      readonly input: object,
    ) {}
  }

  class LanguageModelToolResultPart {
    constructor(
      readonly callId: string,
      readonly content: unknown[],
    ) {}
  }

  class LanguageModelToolResultPart2 {
    constructor(
      readonly callId: string,
      readonly content: unknown[],
    ) {}
  }

  class LanguageModelDataPart {
    constructor(
      readonly data: Uint8Array,
      readonly mimeType: string,
    ) {}
  }

  return {
    LanguageModelTextPart,
    LanguageModelThinkingPart,
    LanguageModelToolCallPart,
    LanguageModelToolResultPart,
    LanguageModelToolResultPart2,
    LanguageModelDataPart,
    LanguageModelChatMessageRole: { System: 1, User: 2, Assistant: 3 },
    LanguageModelChatToolMode: { Auto: 1, Required: 2 },
    extensions: { getExtension: () => undefined },
    workspace: {
      getConfiguration: () => ({
        get: (_key: string, fallback: unknown) => fallback,
      }),
    },
  };
});

vi.mock('../../src/i18n', () => ({ t: (message: string) => message }));
vi.mock('../../src/official-models-manager', () => ({
  officialModelsManager: {},
}));
vi.mock('../../src/client/definitions', () => ({
  FeatureId: { OpenAIUsePreviousResponseId: 'previous_response_id' },
  FEATURES: { previous_response_id: { customCheckers: [() => true] } },
  PROVIDER_TYPES: {},
}));
vi.mock('../../src/logger', () => {
  class RequestLogger {
    constructor(readonly requestId: string) {}
    providerResponseChunk(): void {}
    verbose(): void {}
    usage(): void {}
  }
  return {
    RequestLogger,
    createSimpleHttpLogger: () => undefined,
    authLog: { warn: () => undefined },
  };
});

import { RequestLogger } from '../../src/logger';
import { OpenAICodexProvider } from '../../src/client/openai/codex-client';

const config: ProviderConfig = {
  type: 'openai-codex',
  name: 'codex-test',
  baseUrl: 'https://chatgpt.com/backend-api/codex',
  models: [],
};
const model: ModelConfig = { id: 'test-model', stream: false };
const modelId = 'codex-test/test-model';

class CodexBodyTestProvider extends OpenAICodexProvider {
  readonly requests: unknown[] = [];

  protected override createClient(): OpenAI {
    return new OpenAI({
      apiKey: 'test',
      baseURL: this.baseUrl,
      maxRetries: 0,
      fetch: async (_input, init) => {
        if (typeof init?.body !== 'string') {
          throw new Error('Expected a serialized Responses request');
        }
        const body: unknown = JSON.parse(init.body);
        this.requests.push(body);
        return Response.json({
          id: 'resp-test',
          status: 'completed',
          output: [
            {
              id: 'msg-test',
              type: 'message',
              role: 'assistant',
              status: 'completed',
              content: [{ type: 'output_text', text: 'done', annotations: [] }],
            },
          ],
          usage: null,
        });
      },
    });
  }
}

function message(
  role: vscode.LanguageModelChatMessageRole,
  ...content: vscode.LanguageModelChatRequestMessage['content']
): vscode.LanguageModelChatRequestMessage {
  return { role, content, name: undefined };
}

async function send(
  messages: readonly vscode.LanguageModelChatRequestMessage[],
): Promise<unknown> {
  const provider = new CodexBodyTestProvider(config);
  for await (const _part of provider.streamChat(
    modelId,
    model,
    messages,
    {
      requestInitiator: 'codex-test',
      toolMode: vscode.LanguageModelChatToolMode.Auto,
    },
    { performance: { tts: Date.now(), ttf: 0, ttft: 0, tps: 0, tl: 0 } },
    {
      isCancellationRequested: false,
      onCancellationRequested: () => ({ dispose: () => undefined }),
    },
    new RequestLogger('codex-test'),
    { kind: 'none' },
  )) {
    // drain
  }
  expect(provider.requests).toHaveLength(1);
  return provider.requests[0];
}

describe('Codex request body reasoning items', () => {
  it('drops text-only reasoning instead of sending reasoning content', async () => {
    const request = await send([
      message(
        vscode.LanguageModelChatMessageRole.User,
        new vscode.LanguageModelTextPart('question'),
      ),
      message(
        vscode.LanguageModelChatMessageRole.Assistant,
        new vscode.LanguageModelThinkingPart(
          'Encrypted thinking...\n**Inspecting the file and guidance**',
        ),
      ),
    ]);

    expect(request).toMatchObject({
      store: false,
      include: expect.arrayContaining(['reasoning.encrypted_content']),
      input: [{ role: 'user' }],
    });
    expect(JSON.stringify(request)).not.toContain('Encrypted thinking');
    expect(JSON.stringify((request as { input: unknown }).input)).not.toContain(
      'reasoning_text',
    );
  });

  it('keeps encrypted reasoning without sending reasoning content', async () => {
    const request = await send([
      message(
        vscode.LanguageModelChatMessageRole.User,
        new vscode.LanguageModelTextPart('question'),
      ),
      message(
        vscode.LanguageModelChatMessageRole.Assistant,
        new vscode.LanguageModelThinkingPart('visible summary', 'rs-test', {
          redactedData: 'opaque',
        }),
      ),
    ]);

    expect(request).toMatchObject({
      input: [
        { role: 'user' },
        { type: 'reasoning', summary: [], encrypted_content: 'opaque' },
      ],
    });
    expect(JSON.stringify(request)).not.toContain('reasoning_text');
    expect(JSON.stringify(request)).not.toContain('visible summary');
  });
});
