import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const network = vi.hoisted(() => ({
  fetch: vi.fn<typeof fetch>(),
  requests: new Array<Request>(),
}));

vi.mock('vscode', () => {
  class LanguageModelTextPart {
    constructor(readonly value: string) {}
  }
  class LanguageModelThinkingPart {
    constructor(readonly value: string | readonly string[]) {}
  }
  class LanguageModelToolCallPart {
    constructor(readonly callId: string, readonly name: string, readonly input: object) {}
  }
  class LanguageModelToolResultPart {
    constructor(readonly callId: string, readonly content: unknown[]) {}
  }
  return {
    LanguageModelTextPart,
    LanguageModelThinkingPart,
    LanguageModelToolCallPart,
    LanguageModelToolResultPart,
    LanguageModelToolResultPart2: class extends LanguageModelToolResultPart {},
    LanguageModelDataPart: class {
      constructor(readonly data: Uint8Array, readonly mimeType: string) {}
    },
    LanguageModelChatMessageRole: { System: 1, User: 2, Assistant: 3 },
    LanguageModelChatToolMode: { Auto: 1, Required: 2 },
    EventEmitter: class {
      readonly event = () => ({ dispose: () => undefined });
      fire(): void {}
      dispose(): void {}
    },
    ThemeIcon: class { constructor(readonly id: string) {} },
    env: { language: 'en' },
    l10n: { t: (message: string) => message },
    extensions: { getExtension: () => undefined },
    workspace: {
      getConfiguration: () => ({ get: (_key: string, fallback?: unknown) => fallback }),
    },
  };
});

vi.mock('../../src/logger', () => {
  class RequestLogger {
    error(): void {}
    verbose(): void {}
    providerRequest(): void {}
    providerResponseChunk(): void {}
    providerResponseMeta(): void {}
  }
  return { RequestLogger };
});

vi.mock('../../src/client/utils', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/client/utils')>(),
  createCustomFetch: () => network.fetch,
}));

vi.mock('../../src/utils', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/utils')>(),
  sanitizeMessagesForModelSwitch: (
    messages: readonly import('vscode').LanguageModelChatRequestMessage[],
  ) => [...messages],
}));

import * as vscode from 'vscode';
import { FeatureId, PROVIDER_TYPES } from '../../src/client/definitions';
import { isFeatureSupported } from '../../src/client/utils';
import { RequestLogger } from '../../src/logger';
import { applyPresetTemplateSelections } from '../../src/preset-templates';
import type { ModelConfig, ProviderConfig } from '../../src/types';
import {
  findBestMatchingWellKnownModel,
  WELL_KNOWN_MODELS,
} from '../../src/well-known/models';
import { WELL_KNOWN_PROVIDERS } from '../../src/well-known/providers';

const STOP = 'request-captured';
const history: vscode.LanguageModelChatRequestMessage[] = [
  {
    role: vscode.LanguageModelChatMessageRole.User,
    name: undefined,
    content: [new vscode.LanguageModelTextPart('Calculate the answer.')],
  },
];

const QWEN_ENDPOINTS = [
  'https://dashscope.aliyuncs.com/compatible-mode/v1',
  'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
  'https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1',
  'https://token-plan.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1',
] as const;

const QWEN_FEATURES = [
  FeatureId.OpenAIUseReasoningEffortParam,
  FeatureId.OpenAIUseThinkingParam3,
  FeatureId.OpenAIUseReasoningContent,
] as const;

const MINIMAX_ENDPOINTS = [
  'https://api.minimaxi.com/anthropic',
  'https://api.minimax.io/anthropic',
] as const;

beforeEach(() => {
  network.requests.length = 0;
  network.fetch.mockImplementation(async (input, init) => {
    network.requests.push(new Request(input, init));
    return new Response(JSON.stringify({ error: { message: STOP } }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', network.fetch);
});

afterEach(() => vi.unstubAllGlobals());

function requireModel(id: string): ModelConfig {
  const model = WELL_KNOWN_MODELS.find((candidate) => candidate.id === id);
  if (model === undefined) {
    throw new Error(`${id} model was not found`);
  }
  return model;
}

function providerConfig(
  baseUrl: string,
  type: ProviderConfig['type'] = 'openai-chat-completion',
): ProviderConfig {
  return { name: 'New model test', type, baseUrl, models: [] };
}

async function requestBody(
  baseUrl: string,
  model: ModelConfig,
  type: ProviderConfig['type'] = 'openai-chat-completion',
): Promise<Record<string, unknown>> {
  const config: ProviderConfig = {
    ...providerConfig(baseUrl, type),
    proxy: { type: 'direct' },
    retry: { maxRetries: 0 },
  };
  const provider = new PROVIDER_TYPES[type].class(config);
  const send = async () => {
    for await (const part of provider.streamChat(
      model.id,
      { ...model, stream: false },
      history,
      { requestInitiator: 'test', toolMode: vscode.LanguageModelChatToolMode.Auto },
      { performance: { tts: Date.now(), ttf: 0, ttft: 0, tps: 0, tl: 0 } },
      { isCancellationRequested: false, onCancellationRequested: () => ({ dispose: () => undefined }) },
      new RequestLogger('qwen4-max-minimax-m4-test'),
      { kind: 'token', token: 'test-key' },
    )) { void part; }
  };
  await expect(send()).rejects.toThrow(STOP);
  expect(network.requests).toHaveLength(1);
  const body: unknown = await network.requests[0].json();
  return body as Record<string, unknown>;
}

describe('Qwen4-Max catalog support', () => {
  it('declares the official limits and default thinking behavior', () => {
    expect(requireModel('qwen4-max')).toMatchObject({
      id: 'qwen4-max',
      name: 'Qwen4-Max',
      maxInputTokens: 991808,
      maxOutputTokens: 131072,
      stream: true,
      thinking: { type: 'enabled', effort: 'high' },
      capabilities: { toolCalling: true, imageInput: true },
    });
    expect(findBestMatchingWellKnownModel('qwen4-max')?.id).toBe('qwen4-max');
  });

  it('exposes the three native reasoning levels in the configuration schema', () => {
    const model = requireModel('qwen4-max');
    const effortTemplate = model.presetTemplates?.find(
      (template) => template.id === 'reasoningEffort',
    );

    expect(effortTemplate?.default).toBe('high');
    expect(effortTemplate?.presets.map((preset) => preset.id)).toEqual([
      'xhigh',
      'high',
      'low',
    ]);
    expect(
      applyPresetTemplateSelections(model, { reasoningEffort: 'low' }).thinking,
    ).toEqual({ type: 'enabled', effort: 'low' });
  });

  it('maps reasoning effort to Qwen Chat Completion parameters', async () => {
    const body = await requestBody(
      QWEN_ENDPOINTS[2],
      applyPresetTemplateSelections(requireModel('qwen4-max'), {
        reasoningEffort: 'xhigh',
      }),
    );
    expect(body).toMatchObject({
      model: 'qwen4-max',
      enable_thinking: true,
      reasoning_effort: 'xhigh',
    });
    expect(body).not.toHaveProperty('thinking_budget');
    expect(body).not.toHaveProperty('thinking');
  });

  it('disables thinking without sending an effort, budget, or thinking object', async () => {
    const body = await requestBody(QWEN_ENDPOINTS[0], {
      ...requireModel('qwen4-max'),
      thinking: { type: 'disabled' },
    });

    expect(body).toMatchObject({ enable_thinking: false });
    expect(body).not.toHaveProperty('reasoning_effort');
    expect(body).not.toHaveProperty('thinking_budget');
    expect(body).not.toHaveProperty('thinking');
  });

  it.each(QWEN_ENDPOINTS)('enables the Qwen protocol features on %s', (baseUrl) => {
    for (const featureId of QWEN_FEATURES) {
      expect(
        isFeatureSupported(
          featureId,
          providerConfig(baseUrl),
          requireModel('qwen4-max'),
        ),
        `${featureId} should support qwen4-max`,
      ).toBe(true);
    }
  });

  it.each([
    'https://third-party.example/v1',
    'https://token-plan.ap-southeast-1.maas.aliyuncs.com.example/compatible-mode/v1',
  ])('keeps the Qwen protocol features off %s', (baseUrl) => {
    for (const featureId of QWEN_FEATURES) {
      expect(
        isFeatureSupported(
          featureId,
          providerConfig(baseUrl),
          requireModel('qwen4-max'),
        ),
      ).toBe(false);
    }
  });

  it.each([
    'https://dashscope.aliyuncs.com/apps/anthropic',
    'https://dashscope.aliyuncs.com/compatible-mode/v2',
  ])('keeps the Qwen endpoint features off the wrong path %s', (baseUrl) => {
    expect(
      isFeatureSupported(
        FeatureId.OpenAIUseReasoningEffortParam,
        providerConfig(baseUrl),
        requireModel('qwen4-max'),
      ),
    ).toBe(false);
  });

  it('keeps the Qwen protocol features off near-match identities and protocols', () => {
    expect(
      isFeatureSupported(
        FeatureId.OpenAIUseReasoningEffortParam,
        providerConfig(QWEN_ENDPOINTS[0]),
        { id: 'qwen4-max-preview' },
      ),
    ).toBe(false);
    expect(
      isFeatureSupported(
        FeatureId.OpenAIUseReasoningEffortParam,
        providerConfig(QWEN_ENDPOINTS[0], 'openai-responses'),
        requireModel('qwen4-max'),
      ),
    ).toBe(false);
  });

  it.each([
    'Alibaba Cloud Model Studio (China)',
    'Alibaba Cloud Model Studio (International)',
    'Qwen Cloud (China)',
    'Qwen Cloud (International)',
  ])('is available from the %s built-in provider', (providerName) => {
    const provider = WELL_KNOWN_PROVIDERS.find(
      (candidate) => candidate.name === providerName,
    );

    expect(provider?.models).toContain('qwen4-max');
  });

  it('is only offered by OpenAI Chat Completion built-in providers', () => {
    const providers = WELL_KNOWN_PROVIDERS.filter((provider) =>
      provider.models.includes('qwen4-max'),
    );

    expect(providers.length).toBeGreaterThan(0);
    expect(
      providers.every((provider) => provider.type === 'openai-chat-completion'),
    ).toBe(true);
  });
});

describe('MiniMax-M4 catalog support', () => {
  it('declares the official limits and adaptive thinking defaults', () => {
    expect(requireModel('MiniMax-M4')).toMatchObject({
      id: 'MiniMax-M4',
      name: 'MiniMax-M4',
      maxInputTokens: 1000000,
      maxOutputTokens: 262144,
      stream: true,
      thinking: { type: 'auto', effort: 'max' },
      capabilities: { toolCalling: true, imageInput: true },
      temperature: 1.0,
    });
    expect(findBestMatchingWellKnownModel('MiniMax-M4')?.id).toBe('MiniMax-M4');
  });

  it('exposes the five adaptive reasoning levels in the configuration schema', () => {
    const model = requireModel('MiniMax-M4');
    const effortTemplate = model.presetTemplates?.find(
      (template) => template.id === 'reasoningEffort',
    );

    expect(effortTemplate?.default).toBe('max');
    expect(effortTemplate?.presets.map((preset) => preset.id)).toEqual([
      'max',
      'xhigh',
      'high',
      'medium',
      'low',
    ]);
    expect(
      applyPresetTemplateSelections(model, { reasoningEffort: 'low' }).thinking,
    ).toEqual({ type: 'auto', effort: 'low' });
  });

  it.each(MINIMAX_ENDPOINTS)('sends xhigh as xhigh on %s', async (baseUrl) => {
    const body = await requestBody(
      baseUrl,
      applyPresetTemplateSelections(requireModel('MiniMax-M4'), {
        reasoningEffort: 'xhigh',
      }),
      'anthropic',
    );

    expect(body).toMatchObject({
      model: 'MiniMax-M4',
      output_config: { effort: 'xhigh' },
    });
    expect(body).not.toHaveProperty('thinking');
  });

  it('never sends a disabled thinking state for the adaptive-only model', async () => {
    const model: ModelConfig = {
      ...requireModel('MiniMax-M4'),
      thinking: { type: 'disabled' },
    };
    const body = await requestBody(MINIMAX_ENDPOINTS[1], model, 'anthropic');

    expect(body).not.toHaveProperty('thinking');
    expect(body).not.toHaveProperty('output_config');
  });

  it.each(MINIMAX_ENDPOINTS)('enables adaptive and xhigh features on %s', (baseUrl) => {
    for (const featureId of [
      FeatureId.AnthropicAlwaysOnAdaptiveThinking,
      FeatureId.AnthropicXHighEffort,
    ]) {
      expect(
        isFeatureSupported(
          featureId,
          providerConfig(baseUrl, 'anthropic'),
          requireModel('MiniMax-M4'),
        ),
        `${featureId} should support MiniMax-M4`,
      ).toBe(true);
    }
  });

  it.each(['MiniMax (China)', 'MiniMax (International)'])(
    'is available from the %s built-in provider',
    (providerName) => {
      const provider = WELL_KNOWN_PROVIDERS.find(
        (candidate) => candidate.name === providerName,
      );

      expect(provider?.models).toContain('MiniMax-M4');
      expect(provider?.type).toBe('anthropic');
    },
  );
});