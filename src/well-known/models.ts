import type {
  ModelConfig,
  PresetTemplate,
  ProviderConfig,
  ThinkingEffort,
} from '../types';
import type { ProviderPattern } from '../client/types';
import { matchProvider } from '../client/utils';
import {
  adaptiveReasoningEffort,
  budgetReasoningEffort,
  reasoningContext,
  reasoningEffort,
  reasoningMode,
  thinkingMode,
} from './preset-templates';
import { mergeModelCapabilities } from '../model-capabilities';

const DOUBAO_REASONING_EFFORTS = ['high', 'medium', 'low', 'minimal'] as const;
const OPENAI_FULL_REASONING_EFFORTS = [
  'xhigh',
  'high',
  'medium',
  'low',
  'none',
] as const;
const OPENAI_GPT_5_6_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
  'none',
] as const;
const OPENAI_GPT_6_ASTRA_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const OPENAI_GPT_6_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
  'none',
] as const;
const OPENAI_GPT_6_1_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const OPENAI_STANDARD_REASONING_EFFORTS = [
  'high',
  'medium',
  'low',
  'none',
] as const;
const OPENAI_GPT_5_REASONING_EFFORTS = [
  'high',
  'medium',
  'low',
  'minimal',
] as const;
const OPENAI_PRO_REASONING_EFFORTS = ['xhigh', 'high', 'medium'] as const;
const OPENAI_HIGH_ONLY_REASONING_EFFORTS = ['high'] as const;
const OPENAI_CODEX_REASONING_EFFORTS = [
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const OPENAI_OSS_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const TENCENT_HY3_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const TENCENT_HY4_REASONING_EFFORTS = ['high', 'none'] as const;
const DEEPSEEK_V4_REASONING_EFFORTS = ['max', 'high','low', 'none'] as const;
const GLM_5_2_REASONING_EFFORTS = ['max', 'high', 'none'] as const;
const GLM_5_3_REASONING_EFFORTS = ['max', 'high', 'low'] as const;
const KIMI_K3_REASONING_EFFORTS = ['max', 'high', 'low'] as const;
const KIMI_K3_1_REASONING_EFFORTS = ['max', 'high', 'low'] as const;
const MINIMAX_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const NVIDIA_MINIMAX_REASONING_EFFORTS = [
  'high',
  'medium',
  'low',
  'minimal',
] as const;
const ANTHROPIC_OPUS_4_7_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const ANTHROPIC_FABLE_5_REASONING_EFFORTS = [
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const ANTHROPIC_FABLE_5_1_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const ANTHROPIC_OPUS_5_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const ANTHROPIC_5_5_REASONING_EFFORTS = [
  'max',
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const ANTHROPIC_SONNET_5_REASONING_EFFORTS = [
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const ANTHROPIC_OPUS_4_6_REASONING_EFFORTS = [
  'xhigh',
  'high',
  'medium',
  'low',
] as const;
const ANTHROPIC_STANDARD_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const GEMINI_4_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const GEMINI_3_1_PRO_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const GEMINI_3_PRO_REASONING_EFFORTS = ['high', 'low'] as const;
const GEMINI_3_FLASH_REASONING_EFFORTS = [
  'high',
  'medium',
  'low',
  'minimal',
] as const;
const GEMINI_3_8_FLASH_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const GEMINI_2_5_PRO_REASONING_BUDGETS = {
  high: 32768,
  medium: 8192,
  low: 1024,
} as const;
const GEMINI_2_5_FLASH_REASONING_BUDGETS = {
  high: 24576,
  medium: 8192,
  low: 1024,
} as const;
const GROK_4_6_REASONING_EFFORTS = ['xhigh', 'high', 'medium', 'low'] as const;
const GROK_4_5_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const GROK_4_3_REASONING_EFFORTS = ['high', 'medium', 'low', 'none'] as const;
const INCEPTION_REASONING_EFFORTS = ['high', 'medium', 'low'] as const;
const MISTRAL_REASONING_EFFORTS = [
  'xhigh',
  'high',
  'medium',
  'low',
  'minimal',
  'none',
] as const;
const QWEN_4_MAX_REASONING_EFFORTS = ['xhigh', 'high', 'low'] as const;
const QWEN_3_8_REASONING_EFFORTS = ['xhigh', 'medium', 'low'] as const;

function doubaoReasoningEffort(
  defaultEffort: (typeof DOUBAO_REASONING_EFFORTS)[number] | 'auto',
) {
  return reasoningEffort({
    includeAuto: defaultEffort === 'auto',
    supported: DOUBAO_REASONING_EFFORTS,
    default: defaultEffort,
  });
}

function openAiReasoningEffort<T extends readonly ThinkingEffort[]>(
  supported: T,
  defaultEffort: T[number],
) {
  return reasoningEffort({
    supported,
    default: defaultEffort,
  });
}

function anthropicAdaptiveReasoningEffort<T extends readonly ThinkingEffort[]>(
  supported: T,
  defaultEffort: T[number],
) {
  return adaptiveReasoningEffort({
    supported,
    default: defaultEffort,
  });
}

function withThinkingSummaryAuto(template: PresetTemplate): PresetTemplate {
  return {
    ...template,
    presets: template.presets.map((preset) => ({
      ...preset,
      config: preset.config.thinking
        ? {
            ...preset.config,
            thinking: {
              ...preset.config.thinking,
              summary: 'auto',
            },
          }
        : preset.config,
    })),
  };
}

function anthropicBudgetReasoningEffort(
  defaultEffort: 'high' | 'medium' | 'low',
) {
  return budgetReasoningEffort({
    default: defaultEffort,
  });
}

function geminiReasoningEffort<T extends readonly ThinkingEffort[]>(
  supported: T,
  defaultEffort: T[number],
) {
  return reasoningEffort({
    supported,
    default: defaultEffort,
  });
}

function geminiBudgetReasoningEffort(
  budgets: Readonly<Record<'high' | 'medium' | 'low', number>>,
  options?: {
    includeNone?: boolean;
    defaultEffort?: 'auto' | 'none' | 'high' | 'medium' | 'low';
  },
) {
  return budgetReasoningEffort({
    includeAuto: true,
    includeNone: options?.includeNone,
    budgets,
    default: options?.defaultEffort ?? 'auto',
  });
}

function mergeModelConfig(
  base: Partial<ModelConfig>,
  override: Partial<ModelConfig>,
): ModelConfig {
  const mergedCapabilities = mergeModelCapabilities(
    base.capabilities,
    override.capabilities,
  );
  const mergedId = override.id ?? base.id;
  if (!mergedId) {
    throw new Error('Model config merge requires an id.');
  }

  const merged: ModelConfig = {
    id: mergedId,
    ...base,
    ...override,
  };

  if (mergedCapabilities !== undefined) {
    merged.capabilities = mergedCapabilities;
  } else {
    delete merged.capabilities;
  }

  return merged;
}

/**
 * Well-known models configuration
 */
const _WELL_KNOWN_MODELS = [
  {
    id: 'zeta',
    overrides: ['zed-industries/zeta'],
    name: 'Zeta',
    completion: {
      templates: ['zeta1'],
    },
  },
  {
    id: 'zeta-2',
    overrides: ['zed-industries/zeta-2', 'zeta2'],
    name: 'Zeta 2',
    completion: {
      templates: ['zeta2'],
    },
  },
  {
    id: 'zeta-2.1',
    overrides: ['zed-industries/zeta-2.1', 'zeta2.1'],
    name: 'Zeta 2.1',
    completion: {
      templates: ['zeta2.1'],
    },
  },
  {
    id: 'zeta-cloud',
    name: 'Zeta Cloud',
    completion: {
      templates: ['zeta3-internal'],
    },
  },
  {
    id: 'mercury-2',
    name: 'Mercury 2',
    maxInputTokens: 128000,
    maxOutputTokens: 50000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [
      reasoningEffort({
        supported: INCEPTION_REASONING_EFFORTS,
        default: 'high',
      }),
    ],
  },
  {
    id: 'mercury-edit-2',
    name: 'Mercury Edit 2',
    maxInputTokens: 32000,
    maxOutputTokens: 8192,
    stream: false,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
    completion: {
      templates: ['mercury-edit-2'],
    },
  },
  {
    id: 'mistral-medium-3-5',
    name: 'Mistral Medium 3.5',
    maxInputTokens: 256000,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      reasoningEffort({
        supported: MISTRAL_REASONING_EFFORTS,
        default: 'xhigh',
      }),
    ],
  },
  {
    id: 'mistral-small-2603',
    name: 'Mistral Small',
    maxInputTokens: 256000,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      reasoningEffort({
        supported: MISTRAL_REASONING_EFFORTS,
        default: 'xhigh',
      }),
    ],
  },
  {
    id: 'codestral-2508',
    name: 'Codestral',
    maxInputTokens: 128000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    completion: {
      templates: ['codestral'],
    },
  },
  {
    id: 'doubao-seed-evolving',
    overrides: ['doubao-seed-evolving'],
    name: 'Doubao Seed Evolving',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-2-1-pro-260628',
    overrides: ['doubao-Seed-2.1-pro'],
    name: 'Doubao Seed 2.1 Pro',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-2-1-turbo-260628',
    overrides: ['doubao-Seed-2.1-turbo'],
    name: 'Doubao Seed 2.1 Turbo',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-2-0-pro-260215',
    overrides: ['doubao-seed-2-0-pro', 'doubao-seed-2.0-pro'],
    name: 'Doubao Seed 2.0 Pro',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-2-0-lite-260215',
    overrides: ['doubao-seed-2-0-lite', 'doubao-seed-2.0-lite'],
    name: 'Doubao Seed 2.0 Lite',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-2-0-mini-260215',
    overrides: ['doubao-seed-2-0-mini', 'doubao-seed-2.0-mini'],
    name: 'Doubao Seed 2.0 Mini',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-2-0-code-preview-260215',
    overrides: ['doubao-seed-2-0-code', 'doubao-seed-2.0-code'],
    name: 'Doubao Seed 2.0 Code Preview',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-1-8-251228',
    overrides: ['doubao-seed-1.8'],
    name: 'Doubao Seed 1.8',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('high')],
  },
  {
    id: 'doubao-seed-code-preview-251028',
    overrides: [
      'doubao-seed-code',
      'doubao-seed-code-preview',
      'doubao-seed-code-preview-latest',
    ],
    name: 'Doubao Seed Code Preview',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('medium')],
  },
  {
    id: 'doubao-seed-1-6-lite-251015',
    overrides: ['doubao-seed-1.6-lite'],
    name: 'Doubao Seed 1.6 Lite',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('medium')],
  },
  {
    id: 'doubao-seed-1-6-flash-250828',
    overrides: ['doubao-seed-1.6-flash'],
    name: 'Doubao Seed 1.6 Flash',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('medium')],
  },
  {
    id: 'doubao-seed-1-6-vision-250815',
    overrides: ['doubao-seed-1.6-vision'],
    name: 'Doubao Seed 1.6 Vision',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('medium')],
  },
  {
    id: 'doubao-seed-1-6-251015',
    overrides: ['doubao-seed-1.6'],
    name: 'Doubao Seed 1.6',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('medium')],
  },
  {
    id: 'doubao-seed-1-6-250615',
    overrides: ['doubao-seed-1.6'],
    name: 'Doubao Seed 1.6',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('auto')],
  },
  {
    id: 'doubao-seed-1-6-flash-250615',
    overrides: ['doubao-seed-1.6-flash'],
    name: 'Doubao Seed 1.6 Flash',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [doubaoReasoningEffort('medium')],
  },
  {
    id: 'doubao-1-5-pro-32k-250115',
    overrides: ['doubao-1.5-pro-32k'],
    name: 'Doubao 1.5 Pro 32k',
    maxInputTokens: 128000,
    maxOutputTokens: 16000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'doubao-1-5-pro-32k-character-250228',
    overrides: ['doubao-1.5-pro-32k-character'],
    name: 'Doubao 1.5 Pro 32k Character',
    maxInputTokens: 32000,
    maxOutputTokens: 12000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'doubao-1-5-pro-32k-character-250715',
    overrides: ['doubao-1.5-pro-32k-character'],
    name: 'Doubao 1.5 Pro 32k Character',
    maxInputTokens: 32000,
    maxOutputTokens: 12000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'doubao-1-5-lite-32k-250115',
    overrides: ['doubao-1.5-lite-32k'],
    name: 'Doubao 1.5 Lite 32k',
    maxInputTokens: 32000,
    maxOutputTokens: 12000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'doubao-lite-32k-character-250228',
    overrides: ['doubao-lite-32k-character'],
    name: 'Doubao Lite 32k Character',
    maxInputTokens: 32000,
    maxOutputTokens: 4000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    // https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-opus-5-5.html
    id: 'claude-opus-5-5',
    name: 'Claude Opus 5.5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'medium',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_5_5_REASONING_EFFORTS,
          'medium',
        ),
      ),
    ],
  },
  {
    // https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-sonnet-5-5.html
    id: 'claude-sonnet-5-5',
    name: 'Claude Sonnet 5.5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'high',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_5_5_REASONING_EFFORTS,
          'high',
        ),
      ),
    ],
  },
  {
    // https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-haiku-5-5.html
    id: 'claude-haiku-5-5',
    name: 'Claude Haiku 5.5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'medium',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_5_5_REASONING_EFFORTS,
          'medium',
        ),
      ),
    ],
  },
  {
    id: 'claude-fable-5-1',
    name: 'Claude Fable 5.1',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'high',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_FABLE_5_1_REASONING_EFFORTS,
          'high',
        ),
      ),
    ],
  },
  {
    id: 'claude-fable-5',
    name: 'Claude Fable 5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'high',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_FABLE_5_REASONING_EFFORTS,
          'high',
        ),
      ),
    ],
  },
  {
    id: 'claude-mythos-5',
    name: 'Claude Mythos 5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'high',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_FABLE_5_REASONING_EFFORTS,
          'high',
        ),
      ),
    ],
  },
  {
    id: 'claude-opus-5',
    name: 'Claude Opus 5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'high',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_OPUS_5_REASONING_EFFORTS,
          'high',
        ),
      ),
    ],
  },
  {
    id: 'claude-sonnet-5',
    name: 'Claude Sonnet 5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'xhigh',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_SONNET_5_REASONING_EFFORTS,
          'xhigh',
        ),
      ),
    ],
  },
  {
    id: 'claude-opus-4-8',
    overrides: ['claude-opus-4.8', 'claude-opus-4-8-thinking'],
    name: 'Claude Opus 4.8',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'max',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_OPUS_4_7_REASONING_EFFORTS,
          'max',
        ),
      ),
    ],
  },
  {
    id: 'claude-opus-4-7',
    overrides: ['claude-opus-4.7', 'claude-opus-4-7-thinking'],
    name: 'Claude Opus 4.7',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'max',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        anthropicAdaptiveReasoningEffort(
          ANTHROPIC_OPUS_4_7_REASONING_EFFORTS,
          'max',
        ),
      ),
    ],
  },
  {
    id: 'claude-opus-4-6',
    overrides: [
      'claude-opus-4.6',
      'claude-opus-4-6-thinking',
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'anthropic/claude-opus-4-6',
        },
      },
    ],
    name: 'Claude Opus 4.6',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      anthropicAdaptiveReasoningEffort(
        ANTHROPIC_OPUS_4_6_REASONING_EFFORTS,
        'xhigh',
      ),
    ],
  },
  {
    id: 'claude-sonnet-4-6',
    overrides: [
      'claude-sonnet-4.6',
      'claude-sonnet-4-6-thinking',
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'anthropic/claude-sonnet-4-6',
        },
      },
    ],
    name: 'Claude Sonnet 4.6',
    maxInputTokens: 200000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [
      anthropicAdaptiveReasoningEffort(
        ANTHROPIC_STANDARD_REASONING_EFFORTS,
        'high',
      ),
    ],
  },
  {
    id: 'claude-opus-4-5',
    overrides: ['claude-opus-4.5', 'claude-opus-4-5-thinking'],
    name: 'Claude Opus 4.5',
    maxInputTokens: 200000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 32000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [anthropicBudgetReasoningEffort('high')],
  },
  {
    id: 'claude-sonnet-4-5',
    overrides: ['claude-sonnet-4.5', 'claude-sonnet-4-5-thinking'],
    name: 'Claude Sonnet 4.5',
    maxInputTokens: 200000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 16000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [anthropicBudgetReasoningEffort('medium')],
  },
  {
    id: 'claude-haiku-4-5',
    overrides: ['claude-haiku-4.5'],
    name: 'Claude Haiku 4.5',
    maxInputTokens: 200000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 1024,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [anthropicBudgetReasoningEffort('low')],
  },
  {
    id: 'claude-opus-4-1',
    overrides: ['claude-opus-4.1'],
    name: 'Claude Opus 4.1',
    maxInputTokens: 200000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 16000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [anthropicBudgetReasoningEffort('medium')],
  },
  {
    id: 'claude-sonnet-4',
    name: 'Claude Sonnet 4',
    maxInputTokens: 200000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 16000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [anthropicBudgetReasoningEffort('medium')],
  },
  {
    id: 'claude-3-7-sonnet',
    overrides: ['claude-3.7-sonnet'],
    name: 'Claude Sonnet 3.7',
    maxInputTokens: 200000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 16000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [anthropicBudgetReasoningEffort('medium')],
  },
  {
    id: 'claude-opus-4',
    name: 'Claude Opus 4',
    maxInputTokens: 200000,
    maxOutputTokens: 32000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 16000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'multi-find-replace',
    },
    presetTemplates: [anthropicBudgetReasoningEffort('medium')],
  },
  {
    id: 'claude-3-5-sonnet',
    overrides: ['claude-3.5-sonnet'],
    name: 'Claude Sonnet 3.5',
    maxInputTokens: 200000,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'claude-3-5-haiku',
    overrides: ['claude-3.5-haiku'],
    name: 'Claude Haiku 3.5',
    maxInputTokens: 200000,
    maxOutputTokens: 8000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'claude-3-haiku',
    name: 'Claude Haiku 3',
    maxInputTokens: 200000,
    maxOutputTokens: 4000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'claude-3-opus',
    name: 'Claude Opus 3',
    maxInputTokens: 200000,
    maxOutputTokens: 4096,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    // https://developers.openai.com/api/docs/models/gpt-6-astra
    id: 'gpt-6-astra',
    overrides: [
      {
        // Astra tool calling requires Responses on the official API.
        matchers: [
          (provider) =>
            provider.type === 'openai-chat-completion' &&
            matchProvider(provider.baseUrl, 'api.openai.com'),
        ],
        config: { capabilities: { toolCalling: false } },
      },
    ],
    name: 'GPT-6 Astra',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'max',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_6_ASTRA_REASONING_EFFORTS, 'max'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    id: 'gpt-6.1-terra',
    overrides: [
      {
        matchers: [
          (provider) => provider.type === 'openai-chat-completion' && matchProvider(provider.baseUrl, 'api.openai.com'),
        ],
        config: { capabilities: { toolCalling: false } },
      },
    ],
    name: 'GPT-6.1 Terra',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'medium',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_6_REASONING_EFFORTS, 'medium'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    // https://developers.openai.com/api/docs/models/gpt-6.1-sol
    id: 'gpt-6.1-sol',
    overrides: [
      {
        // GPT-6.1 Sol tool calling requires Responses on the official API.
        matchers: [
          (provider) =>
            provider.type === 'openai-chat-completion' &&
            matchProvider(provider.baseUrl, 'api.openai.com'),
        ],
        config: { capabilities: { toolCalling: false } },
      },
    ],
    name: 'GPT-6.1 Sol',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'medium',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_6_1_REASONING_EFFORTS, 'medium'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    // https://developers.openai.com/api/docs/models/gpt-6-sol
    id: 'gpt-6-sol',
    overrides: [{
      matchers: [(provider) => provider.type === 'openai-chat-completion' && matchProvider(provider.baseUrl, 'api.openai.com')],
      config: { capabilities: { toolCalling: false } },
    }],
    name: 'GPT-6 Sol',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'medium',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_6_REASONING_EFFORTS, 'medium'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    // https://developers.openai.com/api/docs/models/gpt-6-luna
    id: 'gpt-6-luna',
    overrides: [{
      matchers: [(provider) => provider.type === 'openai-chat-completion' && matchProvider(provider.baseUrl, 'api.openai.com')],
      config: { capabilities: { toolCalling: false } },
    }],
    name: 'GPT-6 Luna',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'medium',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_6_REASONING_EFFORTS, 'medium'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    id: 'gpt-5.6-sol',
    overrides: ['gpt-5.6'],
    name: 'GPT-5.6 Sol',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_6_REASONING_EFFORTS, 'xhigh'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    id: 'gpt-5.6-terra',
    name: 'GPT-5.6 Terra',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_6_REASONING_EFFORTS, 'xhigh'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    id: 'gpt-5.6-luna',
    name: 'GPT-5.6 Luna',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
      mode: 'standard',
      context: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_6_REASONING_EFFORTS, 'xhigh'),
      reasoningMode(),
      reasoningContext(),
    ],
  },
  {
    id: 'gpt-5.5',
    name: 'GPT-5.5',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_FULL_REASONING_EFFORTS, 'xhigh'),
    ],
  },
  {
    id: 'gpt-5.4',
    name: 'GPT-5.4',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_FULL_REASONING_EFFORTS, 'xhigh'),
    ],
  },
  {
    id: 'gpt-5.4-pro',
    name: 'GPT-5.4 pro',
    maxInputTokens: 1050000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_PRO_REASONING_EFFORTS, 'xhigh'),
    ],
  },
  {
    id: 'gpt-5.4-mini',
    name: 'GPT-5.4 Mini',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'none',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_FULL_REASONING_EFFORTS, 'none'),
    ],
  },
  {
    id: 'gpt-5.4-nano',
    name: 'GPT-5.4 Nano',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'none',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_FULL_REASONING_EFFORTS, 'none'),
    ],
  },
  {
    id: 'gpt-5.3-codex-spark',
    name: 'GPT-5.3-Codex-Spark',
    maxInputTokens: 128000,
    maxOutputTokens: 64000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        openAiReasoningEffort(OPENAI_CODEX_REASONING_EFFORTS, 'xhigh'),
      ),
    ],
  },
  {
    id: 'gpt-5.3-codex',
    overrides: [
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'openai/gpt-5.3-codex',
        },
      },
    ],
    name: 'GPT-5.3-Codex',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        openAiReasoningEffort(OPENAI_CODEX_REASONING_EFFORTS, 'xhigh'),
      ),
    ],
  },
  {
    id: 'gpt-5.2-codex',
    name: 'GPT-5.2-Codex',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
      summary: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      withThinkingSummaryAuto(
        openAiReasoningEffort(OPENAI_CODEX_REASONING_EFFORTS, 'xhigh'),
      ),
    ],
  },
  {
    id: 'gpt-5.2',
    name: 'GPT-5.2',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_FULL_REASONING_EFFORTS, 'xhigh'),
    ],
  },
  {
    id: 'gpt-5.2-pro',
    name: 'GPT-5.2 pro',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_PRO_REASONING_EFFORTS, 'xhigh'),
    ],
  },
  {
    id: 'gpt-5.2-chat-latest',
    name: 'GPT-5.2 Chat',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
  },
  {
    id: 'gpt-5.1',
    name: 'GPT-5.1',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_STANDARD_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gpt-5',
    name: 'GPT-5',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gpt-5-mini',
    name: 'GPT-5 mini',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    id: 'gpt-5-nano',
    name: 'GPT-5 nano',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    id: 'gpt-5.1-codex',
    name: 'GPT-5.1-Codex',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gpt-5.1-codex-max',
    name: 'GPT-5.1-Codex-Max',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_FULL_REASONING_EFFORTS, 'xhigh'),
    ],
  },
  {
    id: 'gpt-5-codex',
    name: 'GPT-5-Codex',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gpt-5.1-codex-mini',
    name: 'GPT-5.1-Codex-mini',
    maxInputTokens: 400000,
    maxOutputTokens: 128000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_GPT_5_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gpt-5-pro',
    name: 'GPT-5 pro',
    maxInputTokens: 400000,
    maxOutputTokens: 272000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_HIGH_ONLY_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gpt-5.1-chat-latest',
    name: 'GPT-5.1 Chat',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-5-chat-latest',
    name: 'GPT-5 Chat',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o mini',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4.1',
    name: 'GPT-4.1',
    maxInputTokens: 1047576,
    maxOutputTokens: 32768,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4.1-mini',
    name: 'GPT-4.1 mini',
    maxInputTokens: 1047576,
    maxOutputTokens: 32768,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4.1-nano',
    name: 'GPT-4.1 nano',
    maxInputTokens: 1047576,
    maxOutputTokens: 32768,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-oss-120b',
    overrides: [
      'gpt-oss:120b',
      'hf:openai/gpt-oss-120b',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'openai/gpt-oss-120b',
          maxOutputTokens: 4096,
        },
      },
      {
        matchers: ['api.cerebras.ai'],
        config: {
          maxOutputTokens: 40000,
        },
      },
    ],
    name: 'GPT-OSS 120B',
    maxInputTokens: 131072,
    maxOutputTokens: 131072,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_OSS_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gpt-oss-20b',
    overrides: [
      'gpt-oss:20b',
      'gpt-oss:latest',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'openai/gpt-oss-20b',
          maxOutputTokens: 4096,
        },
      },
    ],
    name: 'GPT-OSS 20B',
    maxInputTokens: 131072,
    maxOutputTokens: 131072,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
      editTools: 'apply-patch',
    },
    presetTemplates: [
      openAiReasoningEffort(OPENAI_OSS_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'codex-mini-latest',
    name: 'Codex mini',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'o1',
    name: 'o1',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'o1-pro',
    name: 'o1 pro',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: false,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'o1-mini',
    name: 'o1 mini',
    maxInputTokens: 128000,
    maxOutputTokens: 65536,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'o1-preview',
    name: 'o1 preview',
    maxInputTokens: 128000,
    maxOutputTokens: 32768,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'o3',
    name: 'o3',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'o3-mini',
    name: 'o3 mini',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'o3-pro',
    name: 'o3 pro',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: false,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'o3-deep-research',
    name: 'o3 Deep Research',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'o4-mini',
    name: 'o4 mini',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'o4-mini-deep-research',
    name: 'o4 mini Deep Research',
    maxInputTokens: 200000,
    maxOutputTokens: 100000,
    stream: true,
    tokenizer: 'openai',
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4o-search-preview',
    name: 'GPT-4o Search Preview',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'gpt-4o-mini-search-preview',
    name: 'GPT-4o mini Search Preview',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'computer-use-preview',
    name: 'Computer Use Preview',
    maxInputTokens: 8192,
    maxOutputTokens: 1024,
    stream: false,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4.5-preview',
    name: 'GPT-4.5 Preview',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    maxInputTokens: 128000,
    maxOutputTokens: 4096,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gpt-4-turbo-preview',
    name: 'GPT-4 Turbo Preview',
    maxInputTokens: 128000,
    maxOutputTokens: 4096,
    stream: false,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'gpt-4',
    name: 'GPT-4',
    maxInputTokens: 8192,
    maxOutputTokens: 8192,
    stream: true,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    maxInputTokens: 16385,
    maxOutputTokens: 4096,
    stream: false,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'gpt-3.5-turbo-instruct',
    name: 'GPT-3.5 Turbo Instruct',
    maxInputTokens: 4096,
    maxOutputTokens: 4096,
    stream: false,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'babbage-002',
    name: 'babbage-002',
    maxOutputTokens: 16384,
    stream: false,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'davinci-002',
    name: 'davinci-002',
    maxOutputTokens: 16384,
    stream: false,
    tokenizer: 'openai',
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    // https://platform.minimax.io/docs/api-reference/text-anthropic-api.md
    id: 'MiniMax-M4',
    name: 'MiniMax-M4',
    maxInputTokens: 1000000,
    maxOutputTokens: 262144,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    temperature: 1.0,
    presetTemplates: [
      anthropicAdaptiveReasoningEffort(MINIMAX_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    // https://platform.minimax.io/docs/api-reference/text-anthropic-api.md
    id: 'MiniMax-M3.1-Flash',
    overrides: ['MiniMax-M3.1-Flash-Preview'],
    name: 'MiniMax-M3.1-Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 524288,
    stream: true,
    thinking: {
      type: 'auto',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    temperature: 1.0,
    presetTemplates: [
      anthropicAdaptiveReasoningEffort(MINIMAX_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'MiniMax-M3',
    name: 'MiniMax-M3',
    maxInputTokens: 1000000,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode({ default: 'auto' })],
  },
  {
    id: 'MiniMax-M2.7',
    overrides: [
      'minimax-m2.7-free',
      'hf:MiniMaxAI/MiniMax-M2.7',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'minimaxai/minimax-m2.7',
          maxOutputTokens: 32768,
          thinking: {
            type: 'enabled',
            effort: 'high',
          },
          presetTemplates: [
            openAiReasoningEffort(NVIDIA_MINIMAX_REASONING_EFFORTS, 'high'),
          ],
        },
      },
      {
        matchers: [
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'coding.dashscope.aliyuncs.com',
          'coding-intl.dashscope.aliyuncs.com',
          'api-inference.modelscope.cn',
        ],
        config: {
          maxOutputTokens: 32768,
        },
      },
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'minimax/minimax-m2.7',
        },
      },
    ],
    name: 'MiniMax-M2.7',
    maxInputTokens: 204800,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'MiniMax-M2.7-highspeed',
    name: 'MiniMax-M2.7-Highspeed',
    maxInputTokens: 204800,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'MiniMax-M2.5',
    overrides: [
      'minimax-m2.5-free',
      'hf:MiniMaxAI/MiniMax-M2.5',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'minimaxai/minimax-m2.5',
          maxOutputTokens: 32768,
          thinking: {
            type: 'enabled',
            effort: 'high',
          },
          presetTemplates: [
            openAiReasoningEffort(NVIDIA_MINIMAX_REASONING_EFFORTS, 'high'),
          ],
        },
      },
      {
        matchers: [
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'coding.dashscope.aliyuncs.com',
          'coding-intl.dashscope.aliyuncs.com',
          'api-inference.modelscope.cn',
        ],
        config: {
          maxOutputTokens: 32768,
        },
      },
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'minimax/minimax-m2.5',
        },
      },
    ],
    name: 'MiniMax-M2.5',
    maxInputTokens: 204800,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'MiniMax-M2.5-highspeed',
    name: 'MiniMax-M2.5-Highspeed',
    maxInputTokens: 204800,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'MiniMax-M2.1',
    overrides: [
      'minimax-m2.1-free',
      'hf:MiniMaxAI/MiniMax-M2.1',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'minimaxai/minimax-m2.1',
          maxOutputTokens: 32768,
          thinking: {
            type: 'enabled',
            effort: 'high',
          },
          presetTemplates: [
            openAiReasoningEffort(NVIDIA_MINIMAX_REASONING_EFFORTS, 'high'),
          ],
        },
      },
      {
        matchers: [
          'dashscope.aliyuncs.com',
          'coding.dashscope.aliyuncs.com',
          'coding-intl.dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'api-inference.modelscope.cn',
        ],
        config: {
          maxOutputTokens: 32768,
        },
      },
    ],
    name: 'MiniMax-M2.1',
    maxInputTokens: 204800,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'MiniMax-M2.1-highspeed',
    name: 'MiniMax-M2.1-Highspeed',
    maxInputTokens: 204800,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'MiniMax-M2',
    overrides: [
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'minimaxai/minimax-m2',
          maxOutputTokens: 32768,
          thinking: {
            type: 'enabled',
            effort: 'high',
          },
          presetTemplates: [
            openAiReasoningEffort(NVIDIA_MINIMAX_REASONING_EFFORTS, 'high'),
          ],
        },
      },
      {
        matchers: [
          'dashscope.aliyuncs.com',
          'coding.dashscope.aliyuncs.com',
          'coding-intl.dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'api-inference.modelscope.cn',
        ],
        config: {
          maxOutputTokens: 32768,
        },
      },
    ],
    name: 'MiniMax-M2',
    maxInputTokens: 204800,
    maxOutputTokens: 102400,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'ernie-5.0',
    name: 'ERNIE 5.0',
    maxInputTokens: 128000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'ernie-5.0-thinking-preview',
    name: 'ERNIE 5.0 Thinking Preview',
    maxInputTokens: 128000,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'ernie-4.5-turbo-128k',
    name: 'ERNIE 4.5 Turbo 128K',
    maxInputTokens: 128000,
    maxOutputTokens: 12288,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'ernie-4.5-turbo-vl',
    name: 'ERNIE 4.5 Turbo VL',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'ernie-4.5-turbo-vl-preview',
    name: 'ERNIE 4.5 Turbo VL Preview',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'ernie-4.5-turbo-vl-32k-preview',
    name: 'ERNIE 4.5 Turbo VL 32K Preview',
    maxInputTokens: 32000,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'ernie-4.5-vl-28b-a3b',
    name: 'ERNIE 4.5 VL 28B A3B',
    maxInputTokens: 32000,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'ernie-speed-pro-128k',
    name: 'ERNIE Speed Pro 128K',
    maxInputTokens: 128000,
    maxOutputTokens: 4096,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'ernie-lite-pro-128k',
    name: 'ERNIE Lite Pro 128K',
    maxInputTokens: 128000,
    maxOutputTokens: 4096,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qianfan-lightning-128b-a19b',
    name: 'Qianfan Lightning 128B A19B',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'deepseek-flash',
    overrides: ['deepseek-v4.1-flash', 'deepseek-ai/DeepSeek-V4.1-Flash'],
    name: 'DeepSeek V4.1 Flash',
    maxInputTokens: 655360,
    maxOutputTokens: 393216,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(DEEPSEEK_V4_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'deepseek-v4-flash-vision-exp',
    overrides: [
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'deepseek-ai/deepseek-v4-flash-vision-exp',
          maxOutputTokens: 262144,
        },
      },
    ],
    name: 'DeepSeek V4 Flash Vision Exp',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    tokenizer: 'deepseek',
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(DEEPSEEK_V4_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'deepseek-v4-flash',
    overrides: [
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'deepseek-ai/deepseek-v4-flash',
          maxOutputTokens: 262144,
        },
      },
    ],
    name: 'DeepSeek V4 Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [
      openAiReasoningEffort(DEEPSEEK_V4_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'deepseek-v4-pro',
    overrides: [
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'deepseek-ai/deepseek-v4-pro',
          maxOutputTokens: 16384,
        },
      },
    ],
    name: 'DeepSeek V4 Pro',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [
      openAiReasoningEffort(DEEPSEEK_V4_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'deepseek-chat',
    name: 'DeepSeek Chat',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-reasoner',
    name: 'DeepSeek Reasoner',
    maxInputTokens: 128000,
    maxOutputTokens: 64000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-v3.2',
    overrides: [
      'ark-code-latest',
      'deepseek-ai/deepseek-v3.2',
      'hf:deepseek-ai/DeepSeek-V3.2',
    ],
    name: 'DeepSeek V3.2',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'deepseek-v3.2-exp',
    name: 'DeepSeek V3.2 Exp',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'deepseek-v3.2-speciale',
    name: 'DeepSeek V3.2 Speciale',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'deepseek-v3.1',
    overrides: ['deepseek-ai/deepseek-v3.1'],
    name: 'DeepSeek V3.1',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'deepseek-v3.1-terminus',
    overrides: ['deepseek-ai/deepseek-v3.1-terminus'],
    name: 'DeepSeek V3.1 Terminus',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'deepseek-v3',
    overrides: ['hf:deepseek-ai/DeepSeek-V3'],
    name: 'DeepSeek V3',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-v3-0324',
    overrides: ['hf:deepseek-ai/DeepSeek-V3-0324'],
    name: 'DeepSeek V3 (0324)',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-r1',
    overrides: ['deepseek-ai/deepseek-r1'],
    name: 'DeepSeek R1',
    maxInputTokens: 128000,
    maxOutputTokens: 32768,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 0.6,
  },
  {
    id: 'deepseek-r1-0528',
    overrides: [
      'deepseek-ai/deepseek-r1-0528',
      'hf:deepseek-ai/DeepSeek-R1-0528',
    ],
    name: 'DeepSeek R1 (0528)',
    maxInputTokens: 128000,
    maxOutputTokens: 32768,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 0.6,
  },
  {
    id: 'deepseek-v2',
    name: 'DeepSeek V2',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-v2.5',
    name: 'DeepSeek V2.5',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-coder',
    name: 'DeepSeek Coder',
    maxInputTokens: 16384,
    maxOutputTokens: 4096,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-coder-v2',
    name: 'DeepSeek Coder V2',
    maxInputTokens: 128000,
    maxOutputTokens: 8000,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-math-v2',
    name: 'DeepSeek Math V2',
    maxInputTokens: 4096,
    maxOutputTokens: 4096,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
    temperature: 0.0,
  },
  {
    id: 'deepseek-vl',
    name: 'DeepSeek VL',
    maxInputTokens: 4096,
    maxOutputTokens: 4096,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
    temperature: 1.0,
  },
  {
    id: 'deepseek-vl2',
    name: 'DeepSeek VL2',
    maxInputTokens: 4096,
    maxOutputTokens: 4096,
    stream: true,
    tokenizer: 'deepseek',
    completion: { templates: ['fim'] },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
    temperature: 1.0,
  },
  {
    // https://platform.kimi.ai/docs/guide/kimi-k3-1-pro-quickstart.md
    id: 'kimi-k3.1-pro',
    overrides: [
      {
        matchers: ['api.kimi.com/coding', 'api.kimi.ai/coding'],
        config: {
          id: 'k3.1-pro',
          thinking: {
            type: 'enabled',
            effort: 'high',
          },
          maxOutputTokens: 131072,
          presetTemplates: [
            openAiReasoningEffort(KIMI_K3_1_REASONING_EFFORTS, 'high'),
          ],
        },
      },
    ],
    name: 'Kimi K3.1 Pro',
    maxInputTokens: 1048576,
    maxOutputTokens: 1048576,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(KIMI_K3_1_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    // https://platform.kimi.ai/docs/guide/kimi-k3-1-pro-quickstart.md
    id: 'kimi-k3.1-pro-highspeed',
    overrides: [
      {
        matchers: ['api.kimi.com/coding', 'api.kimi.ai/coding'],
        config: {
          id: 'k3.1-pro-highspeed',
          thinking: {
            type: 'enabled',
            effort: 'high',
          },
          maxOutputTokens: 131072,
          presetTemplates: [
            openAiReasoningEffort(KIMI_K3_1_REASONING_EFFORTS, 'high'),
          ],
        },
      },
    ],
    name: 'Kimi K3.1 Pro Highspeed',
    maxInputTokens: 1048576,
    maxOutputTokens: 1048576,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(KIMI_K3_1_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'kimi-k3',
    overrides: [
      {
        matchers: ['api.kimi.com/coding'],
        config: {
          id: 'k3',
        },
      },
    ],
    name: 'Kimi K3',
    maxInputTokens: 1048576,
    maxOutputTokens: 131072,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(KIMI_K3_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    // https://www.kimi.com/code/docs/en/kimi-code/models.html
    id: 'k3-256k',
    name: 'Kimi K3 256K',
    maxInputTokens: 262144,
    maxOutputTokens: 131072,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(KIMI_K3_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'kimi-k2.8-preview',
    overrides: [
      {
        matchers: ['api.kimi.com/coding', 'api.kimi.ai/coding'],
        config: {
          id: 'kimi-for-coding',
        },
      },
    ],
    name: 'Kimi K2.8 Preview',
    maxInputTokens: 1048576,
    maxOutputTokens: 131072,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(KIMI_K3_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'kimi-k2.7-code-highspeed',
    overrides: [
      {
        matchers: ['api.kimi.com/coding'],
        config: {
          id: 'kimi-for-coding-highspeed',
        },
      },
    ],
    name: 'Kimi K2.7 Code Highspeed',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'kimi-k2.7-code',
    name: 'Kimi K2.7 Code',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'kimi-k2.6',
    overrides: [
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'moonshotai/kimi-k2.6',
          maxOutputTokens: 32768,
        },
      },
      {
        matchers: [
          'ark.cn-beijing.volces.com',
          'ark.ap-southeast.bytepluses.com',
          'coding.dashscope.aliyuncs.com',
          'coding-intl.dashscope.aliyuncs.com',
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'api-inference.modelscope.cn',
        ],
        config: {
          maxOutputTokens: 32768,
        },
      },
    ],
    name: 'Kimi K2.6',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'kimi-k2.5',
    overrides: [
      'kimi-k2.5-free',
      'hf:moonshotai/Kimi-K2.5',
      'hf:nvidia/Kimi-K2.5-NVFP4',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'moonshotai/kimi-k2.5',
          maxOutputTokens: 32768,
        },
      },
      {
        matchers: [
          'ark.cn-beijing.volces.com',
          'ark.ap-southeast.bytepluses.com',
          'coding.dashscope.aliyuncs.com',
          'coding-intl.dashscope.aliyuncs.com',
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'api-inference.modelscope.cn',
        ],
        config: {
          maxOutputTokens: 32768,
        },
      },
    ],
    name: 'Kimi K2.5',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'kimi-k2-thinking',
    overrides: [
      'moonshotai/kimi-k2-thinking',
      'hf:moonshotai/Kimi-K2-Thinking',
      {
        matchers: [
          'ark.cn-beijing.volces.com',
          'ark.ap-southeast.bytepluses.com',
          'coding-southeast.bytepluses.com',
          'coding-intl.dashscope.aliyuncs.com',
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'api-inference.modelscope.cn',
        ],
        config: {
          maxOutputTokens: 32768,
        },
      },
    ],
    name: 'Kimi K2 Thinking',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'kimi-k2-thinking-turbo',
    name: 'Kimi K2 Thinking Turbo',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 1.0,
  },
  {
    id: 'kimi-k2-0905-preview',
    overrides: [
      'kimi-k2',
      'moonshotai/kimi-k2-instruct',
      'moonshotai/kimi-k2-instruct-0905',
      'hf:moonshotai/Kimi-K2-Instruct-0905',
    ],
    name: 'Kimi K2 0905 Preview',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 0.6,
  },
  {
    id: 'kimi-k2-0711-preview',
    name: 'Kimi K2 0711 Preview',
    maxInputTokens: 128000,
    maxOutputTokens: 64000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 0.6,
  },
  {
    id: 'kimi-k2-turbo-preview',
    name: 'Kimi K2 Turbo Preview',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    temperature: 0.6,
  },
  {
    id: 'qwen4-max',
    name: 'Qwen4-Max',
    maxInputTokens: 991808,
    maxOutputTokens: 131072,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    parallelToolCalling: false,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      reasoningEffort({
        supported: QWEN_4_MAX_REASONING_EFFORTS,
        default: 'high',
      }),
    ],
  },
  {
    id: 'qwen3.8-max',
    name: 'Qwen3.8-Max',
    maxInputTokens: 983616,
    maxOutputTokens: 131072,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    parallelToolCalling: false,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      reasoningEffort({
        supported: QWEN_3_8_REASONING_EFFORTS,
        default: 'xhigh',
      }),
    ],
  },
  {
    id: 'qwen3.8-flash-next',
    overrides: [
      'hf:Qwen/Qwen3.8-Flash-Next',
      {
        matchers: [
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'dashscope-us.aliyuncs.com',
          'token-plan.cn-beijing.maas.aliyuncs.com',
          'token-plan.ap-southeast-1.maas.aliyuncs.com',
        ],
        config: {
          id: 'qwen3.8-flash',
          maxInputTokens: 983616,
        },
      },
    ],
    name: 'Qwen3.8-Flash-Next',
    maxInputTokens: 262144,
    maxOutputTokens: 131072,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    parallelToolCalling: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      reasoningEffort({
        supported: QWEN_3_8_REASONING_EFFORTS,
        default: 'xhigh',
      }),
    ],
  },
  {
    id: 'qwen3.8-27b',
    overrides: [
      'hf:Qwen/Qwen3.8-27B',
      {
        matchers: [
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'dashscope-us.aliyuncs.com',
          'token-plan.cn-beijing.maas.aliyuncs.com',
          'token-plan.ap-southeast-1.maas.aliyuncs.com',
        ],
        config: {
          maxInputTokens: 983616,
        },
      },
    ],
    name: 'Qwen3.8-27B',
    maxInputTokens: 262144,
    maxOutputTokens: 131072,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      reasoningEffort({
        supported: QWEN_3_8_REASONING_EFFORTS,
        default: 'xhigh',
      }),
    ],
  },
  {
    id: 'qwen3.7-max',
    name: 'Qwen3.7-Max',
    maxInputTokens: 1000000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen3.7-plus',
    name: 'Qwen3.7-Plus',
    maxInputTokens: 1000000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.6-max-preview',
    name: 'Qwen3.6-Max-Preview',
    maxInputTokens: 256000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.6-plus',
    name: 'Qwen3.6-Plus',
    maxInputTokens: 1000000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.6-flash',
    name: 'Qwen3.6-Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-plus',
    name: 'Qwen3.5-Plus',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-flash',
    name: 'Qwen3.5-Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.6-35b-a3b',
    name: 'Qwen3.6-35B-A3B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-397b-a17b',
    overrides: [
      'hf:Qwen/Qwen3.5-397B-A17B',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'qwen/qwen3.5-397b-a17b',
          maxOutputTokens: 32768,
        },
      },
    ],
    name: 'Qwen3.5-397B-A17B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-122b-a10b',
    name: 'Qwen3.5-122B-A10B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-27b',
    name: 'Qwen3.5-27B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-35b-a3b',
    name: 'Qwen3.5-35B-A3B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-9b',
    name: 'Qwen3.5-9B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-4b',
    name: 'Qwen3.5-4B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-2b',
    name: 'Qwen3.5-2B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3.5-0.8b',
    name: 'Qwen3.5-0.8B',
    maxInputTokens: 262144,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-max-2026-01-23',
    name: 'Qwen3-Max-Thinking',
    maxInputTokens: 252000,
    maxOutputTokens: 32000,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen3-max',
    name: 'Qwen3-Max',
    maxInputTokens: 262144,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-plus',
    name: 'Qwen-Plus',
    maxInputTokens: 1000000,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-flash',
    name: 'Qwen-Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-turbo',
    name: 'Qwen-Turbo',
    maxInputTokens: 131072,
    maxOutputTokens: 8192,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-max',
    name: 'Qwen-Max',
    maxInputTokens: 32768,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen3-coder-next',
    name: 'Qwen3-Coder-Next',
    maxInputTokens: 262144,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen3-coder-plus',
    name: 'Qwen3-Coder-Plus',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen3-coder-flash',
    name: 'Qwen3-Coder-Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwq-plus',
    name: 'QwQ-Plus',
    maxInputTokens: 131072,
    maxOutputTokens: 8192,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qvq-max',
    name: 'QVQ-Max',
    maxInputTokens: 131072,
    maxOutputTokens: 8192,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-plus',
    name: 'Qwen3-VL-Plus',
    maxInputTokens: 262144,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-flash',
    name: 'Qwen3-VL-Flash',
    maxInputTokens: 262144,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-32b-instruct',
    name: 'Qwen3-VL-32B-Instruct',
    maxInputTokens: 131072,
    maxOutputTokens: 32768,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen-vl-ocr',
    name: 'Qwen-VL-OCR',
    maxInputTokens: 34096,
    maxOutputTokens: 4096,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen-vl-max',
    name: 'Qwen-VL-Max',
    maxInputTokens: 131072,
    maxOutputTokens: 32768,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen-vl-plus',
    name: 'Qwen-VL-Plus',
    maxInputTokens: 131072,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen-plus-character-ja',
    name: 'Qwen-Plus Character (JA)',
    maxInputTokens: 8192,
    maxOutputTokens: 512,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'qwen3-max-preview',
    name: 'Qwen3-Max Preview',
    maxInputTokens: 81920,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-long-latest',
    name: 'Qwen-Long',
    maxInputTokens: 10000000,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-doc-turbo',
    name: 'Qwen-Doc-Turbo',
    maxInputTokens: 131072,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-deep-research',
    name: 'Qwen Deep Research',
    maxInputTokens: 1000000,
    maxOutputTokens: 32768,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-math-plus',
    name: 'Qwen-Math-Plus',
    maxInputTokens: 4096,
    maxOutputTokens: 3072,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-math-turbo',
    name: 'Qwen-Math-Turbo',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qvq-plus',
    name: 'QVQ-Plus',
    maxInputTokens: 131072,
    maxOutputTokens: 8192,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen-coder-plus',
    name: 'Qwen-Coder-Plus',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen-coder-turbo',
    name: 'Qwen-Coder-Turbo',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwq-32b',
    overrides: ['qwq:32b', 'qwq:latest', 'qwen/qwq-32b'],
    name: 'QwQ 32B',
    maxInputTokens: 131072,
    maxOutputTokens: 8192,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwq-32b-preview',
    name: 'QwQ 32B Preview',
    maxInputTokens: 32768,
    maxOutputTokens: 16384,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qvq-72b-preview',
    name: 'QVQ 72B Preview',
    maxInputTokens: 32768,
    maxOutputTokens: 16384,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'llama-3.1-8b',
    overrides: [
      'llama3.1-8b',
      {
        matchers: ['api.cerebras.ai'],
        config: {
          maxInputTokens: 32000,
          maxOutputTokens: 8000,
        },
      },
    ],
    name: 'Llama 3.1 8B',
    maxInputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'llama-3.1-70b',
    overrides: ['llama3.1-70b'],
    name: 'Llama 3.1 70B',
    maxInputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'llama-3.1-405b',
    overrides: ['llama3.1-405b'],
    name: 'Llama 3.1 405B',
    maxInputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'llama-3.3-70b',
    overrides: ['llama3.3-70b', 'hf:meta-llama/Llama-3.3-70B-Instruct'],
    name: 'Llama 3.3 70B',
    maxInputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen1.5-7b-chat',
    overrides: ['qwen:7b'],
    name: 'Qwen1.5 7B Chat',
    stream: true,
  },
  {
    id: 'qwen1.5-14b-chat',
    overrides: ['qwen:14b'],
    name: 'Qwen1.5 14B Chat',
    stream: true,
  },
  {
    id: 'qwen1.5-32b-chat',
    overrides: ['qwen:32b'],
    name: 'Qwen1.5 32B Chat',
    stream: true,
  },
  {
    id: 'qwen1.5-72b-chat',
    overrides: ['qwen:72b'],
    name: 'Qwen1.5 72B Chat',
    stream: true,
  },
  {
    id: 'qwen1.5-110b-chat',
    overrides: ['qwen:110b'],
    name: 'Qwen1.5 110B Chat',
    stream: true,
  },
  {
    id: 'qwen2-7b-instruct',
    overrides: ['qwen2:7b', 'qwen/qwen2-7b-instruct'],
    name: 'Qwen2 7B Instruct',
    stream: true,
  },
  {
    id: 'qwen2-72b-instruct',
    overrides: ['qwen2:72b'],
    name: 'Qwen2 72B Instruct',
    stream: true,
  },
  {
    id: 'qwen2-57b-a14b-instruct',
    name: 'Qwen2 57B A14B Instruct',
    stream: true,
  },
  {
    id: 'qwen2-vl-72b-instruct',
    overrides: ['qwen2-vl:72b'],
    name: 'Qwen2-VL 72B Instruct',
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen2.5-0.5b-instruct',
    overrides: ['qwen2.5:0.5b'],
    name: 'Qwen2.5 0.5B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-1.5b-instruct',
    overrides: ['qwen2.5:1.5b'],
    name: 'Qwen2.5 1.5B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-3b-instruct',
    overrides: ['qwen2.5:3b'],
    name: 'Qwen2.5 3B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-7b-instruct',
    overrides: ['qwen2.5:7b', 'qwen2.5:latest', 'qwen/qwen2.5-7b-instruct'],
    name: 'Qwen2.5 7B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-7b-instruct-1m',
    name: 'Qwen2.5 7B Instruct (1M)',
    maxInputTokens: 1000000,
    stream: true,
  },
  {
    id: 'qwen2.5-14b-instruct',
    overrides: ['qwen2.5:14b'],
    name: 'Qwen2.5 14B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-14b-instruct-1m',
    name: 'Qwen2.5 14B Instruct (1M)',
    maxInputTokens: 1000000,
    stream: true,
  },
  {
    id: 'qwen2.5-32b-instruct',
    overrides: ['qwen2.5:32b'],
    name: 'Qwen2.5 32B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-72b-instruct',
    overrides: ['qwen2.5:72b'],
    name: 'Qwen2.5 72B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-coder-0.5b-instruct',
    overrides: ['qwen2.5-coder:0.5b'],
    name: 'Qwen2.5 Coder 0.5B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen2.5-coder-1.5b-instruct',
    overrides: ['qwen2.5-coder:1.5b'],
    name: 'Qwen2.5 Coder 1.5B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen2.5-coder-3b-instruct',
    overrides: ['qwen2.5-coder:3b'],
    name: 'Qwen2.5 Coder 3B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen2.5-coder-7b-instruct',
    overrides: ['qwen2.5-coder:7b', 'qwen/qwen2.5-coder-7b-instruct'],
    name: 'Qwen2.5 Coder 7B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen2.5-coder-14b-instruct',
    overrides: ['qwen2.5-coder:14b'],
    name: 'Qwen2.5 Coder 14B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen2.5-coder-32b-instruct',
    overrides: ['qwen2.5-coder:32b', 'qwen/qwen2.5-coder-32b-instruct'],
    name: 'Qwen2.5 Coder 32B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen2.5-math-1.5b-instruct',
    name: 'Qwen2.5 Math 1.5B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-math-7b-instruct',
    name: 'Qwen2.5 Math 7B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-math-72b-instruct',
    name: 'Qwen2.5 Math 72B Instruct',
    stream: true,
  },
  {
    id: 'qwen2.5-vl-3b-instruct',
    overrides: ['qwen2.5vl:3b', 'qwen2.5-vl:3b'],
    name: 'Qwen2.5-VL 3B Instruct',
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen2.5-vl-7b-instruct',
    overrides: ['qwen2.5vl:7b', 'qwen2.5-vl:7b'],
    name: 'Qwen2.5-VL 7B Instruct',
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen2.5-vl-32b-instruct',
    overrides: ['qwen2.5vl:32b', 'qwen2.5-vl:32b'],
    name: 'Qwen2.5-VL 32B Instruct',
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-0.6b',
    overrides: ['qwen3:0.6b'],
    name: 'Qwen3 0.6B',
    maxInputTokens: 30720,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-1.7b',
    overrides: ['qwen3:1.7b'],
    name: 'Qwen3 1.7B',
    maxInputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-4b',
    overrides: ['qwen3:4b'],
    name: 'Qwen3 4B',
    maxInputTokens: 129024,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-8b',
    overrides: ['qwen3:8b', 'qwen3:latest'],
    name: 'Qwen3 8B',
    maxInputTokens: 129024,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-14b',
    overrides: ['qwen3:14b'],
    name: 'Qwen3 14B',
    maxInputTokens: 129024,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-32b',
    overrides: ['qwen3:32b', 'qwen-3-32b'],
    name: 'Qwen3 32B',
    maxInputTokens: 129024,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-30b-a3b',
    overrides: ['qwen3:30b'],
    name: 'Qwen3 30B A3B',
    maxInputTokens: 129024,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-235b-a22b',
    overrides: ['qwen3:235b', 'qwen/qwen3-235b-a22b'],
    name: 'Qwen3 235B A22B',
    maxInputTokens: 129024,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-next-80b-a3b-thinking',
    overrides: ['qwen/qwen3-next-80b-a3b-thinking'],
    name: 'Qwen3 Next 80B A3B Thinking',
    maxInputTokens: 131072,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-next-80b-a3b-instruct',
    overrides: ['qwen3-next:80b', 'qwen/qwen3-next-80b-a3b-instruct'],
    name: 'Qwen3 Next 80B A3B Instruct',
    maxInputTokens: 129024,
    stream: true,
  },
  {
    id: 'qwen3-235b-a22b-thinking-2507',
    overrides: ['hf:Qwen/Qwen3-235B-A22B-Thinking-2507'],
    name: 'Qwen3 235B A22B Thinking 2507',
    maxInputTokens: 126976,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-235b-a22b-instruct-2507',
    overrides: [
      'qwen-3-235b-a22b-instruct-2507',
      {
        matchers: ['api.cerebras.ai'],
        config: {
          maxInputTokens: 131000,
          maxOutputTokens: 40000,
        },
      },
    ],
    name: 'Qwen3 235B A22B Instruct 2507',
    maxInputTokens: 129024,
    stream: true,
  },
  {
    id: 'qwen3-30b-a3b-thinking-2507',
    name: 'Qwen3 30B A3B Thinking 2507',
    maxInputTokens: 126976,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
    },
  },
  {
    id: 'qwen3-30b-a3b-instruct-2507',
    name: 'Qwen3 30B A3B Instruct 2507',
    maxInputTokens: 129024,
    stream: true,
  },
  {
    id: 'qwen3-coder-480b-a35b-instruct',
    overrides: [
      'qwen3-coder:480b',
      'qwen3-coder',
      'qwen/qwen3-coder-480b-a35b-instruct',
      'hf:Qwen/Qwen3-Coder-480B-A35B-Instruct',
    ],
    name: 'Qwen3 Coder 480B A35B Instruct',
    maxInputTokens: 262144,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen3-coder-30b-a3b-instruct',
    overrides: ['qwen3-coder:30b', 'qwen3-coder:latest'],
    name: 'Qwen3 Coder 30B A3B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'qwen3-vl-235b-a22b-thinking',
    name: 'Qwen3-VL 235B A22B Thinking',
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-235b-a22b-instruct',
    overrides: ['qwen3-vl:235b'],
    name: 'Qwen3-VL 235B A22B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-32b-thinking',
    overrides: ['qwen3-vl:32b'],
    name: 'Qwen3-VL 32B Thinking',
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-30b-a3b-thinking',
    name: 'Qwen3-VL 30B A3B Thinking',
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-30b-a3b-instruct',
    overrides: ['qwen3-vl:30b'],
    name: 'Qwen3-VL 30B A3B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-8b-thinking',
    name: 'Qwen3-VL 8B Thinking',
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-vl-8b-instruct',
    overrides: ['qwen3-vl:8b', 'qwen3-vl:latest'],
    name: 'Qwen3-VL 8B Instruct',
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-omni-flash',
    name: 'Qwen3-Omni-Flash',
    maxInputTokens: 65536,
    maxOutputTokens: 16384,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-omni-flash-realtime',
    name: 'Qwen3-Omni-Flash-Realtime',
    maxInputTokens: 65536,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen3-omni-30b-a3b-captioner',
    name: 'Qwen3-Omni 30B A3B Captioner',
    maxOutputTokens: 32768,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'qwen2.5-omni-7b',
    name: 'Qwen2.5-Omni-7B',
    maxInputTokens: 32768,
    maxOutputTokens: 2048,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen-omni-turbo',
    name: 'Qwen-Omni-Turbo',
    maxInputTokens: 32768,
    maxOutputTokens: 2048,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'qwen-omni-turbo-realtime',
    name: 'Qwen-Omni-Turbo-Realtime',
    maxInputTokens: 32768,
    maxOutputTokens: 2048,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'mimo-v2.6-pro-ultraspeed',
    name: 'MiMo V2.6 Pro UltraSpeed',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'mimo-v2.6-pro',
    name: 'MiMo V2.6 Pro',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'mimo-v2.6-flash',
    name: 'MiMo V2.6 Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'mimo-v2.5-pro-ultraspeed',
    name: 'MiMo V2.5 Pro UltraSpeed',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'mimo-v2.5-pro',
    name: 'MiMo V2.5 Pro',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'mimo-v2.5',
    name: 'MiMo V2.5',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'mimo-v2-pro',
    name: 'MiMo V2 Pro',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'mimo-v2-omni',
    name: 'MiMo V2 Omni',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'mimo-v2-flash',
    name: 'MiMo V2 Flash',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-5.3',
    overrides: ['z-ai/glm-5.3'],
    name: 'GLM-5.3',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [
      openAiReasoningEffort(GLM_5_3_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'glm-5.3-flashx',
    overrides: ['z-ai/glm-5.3-flashx'],
    name: 'GLM-5.3-FlashX',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(GLM_5_3_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'glm-5.3-flash',
    overrides: ['z-ai/glm-5.3-flash', 'hf:zai-org/GLM-5.3-Flash'],
    name: 'GLM-5.3-Flash',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      openAiReasoningEffort(GLM_5_3_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'glm-5.2',
    overrides: ["z-ai/glm-5.2"],
    name: 'GLM-5.2',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'max',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [
      openAiReasoningEffort(GLM_5_2_REASONING_EFFORTS, 'max'),
    ],
  },
  {
    id: 'glm-5.1',
    overrides: [
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'z-ai/glm5.1',
          maxOutputTokens: 32768,
        },
      },
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'z-ai/glm-5.1',
        },
      },
    ],
    name: 'GLM-5.1',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-5v-turbo',
    name: 'GLM-5V-Turbo',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-5-turbo',
    name: 'GLM-5-Turbo',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-5',
    overrides: [
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'z-ai/glm5',
          maxOutputTokens: 32768,
        },
      },
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'z-ai/glm-5',
        },
      },
    ],
    name: 'GLM-5',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.7',
    overrides: [
      'glm-4.7-free',
      'hf:zai-org/GLM-4.7',
      {
        matchers: ['integrate.api.nvidia.com'],
        config: {
          id: 'z-ai/glm4.7',
          maxOutputTokens: 32768,
        },
      },
      {
        matchers: ['api.cerebras.ai'],
        config: {
          id: 'zai-glm-4.7',
          maxInputTokens: 131000,
          maxOutputTokens: 40000,
        },
      },
    ],
    name: 'GLM-4.7',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.7-flash',
    name: 'GLM-4.7-Flash',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.7-flashx',
    name: 'GLM-4.7-FlashX',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.6',
    name: 'GLM-4.6',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.5',
    name: 'GLM-4.5',
    maxInputTokens: 128000,
    maxOutputTokens: 96000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.5-x',
    name: 'GLM-4.5-X',
    maxInputTokens: 128000,
    maxOutputTokens: 96000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.5-air',
    name: 'GLM-4.5-Air',
    maxInputTokens: 128000,
    maxOutputTokens: 96000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.5-airx',
    name: 'GLM-4.5-AirX',
    maxInputTokens: 128000,
    maxOutputTokens: 96000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4-plus',
    name: 'GLM-4-Plus',
    maxInputTokens: 128000,
    maxOutputTokens: 4096,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-4-air-250414',
    overrides: ['glm-4-air'],
    name: 'GLM-4-Air-250414',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-4-long',
    name: 'GLM-4-Long',
    maxInputTokens: 1000000,
    maxOutputTokens: 4096,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-4-airx',
    name: 'GLM-4-AirX',
    maxInputTokens: 8192,
    maxOutputTokens: 4096,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-4-flashx-250414',
    overrides: ['glm-4-flashx'],
    name: 'GLM-4-FlashX-250414',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-4.5-flash',
    name: 'GLM-4.5-Flash',
    maxInputTokens: 128000,
    maxOutputTokens: 96000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-4-flash-250414',
    overrides: ['glm-4-flash'],
    name: 'GLM-4-Flash-250414',
    maxInputTokens: 128000,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'glm-4.6v',
    name: 'GLM-4.6V',
    maxInputTokens: 128000,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 8192,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.5v',
    name: 'GLM-4.5V',
    maxInputTokens: 64000,
    maxOutputTokens: 16384,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 8192,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.1v-thinking-flashx',
    name: 'GLM-4.1V-Thinking-FlashX',
    maxInputTokens: 64000,
    maxOutputTokens: 16384,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 8192,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.6v-flash',
    name: 'GLM-4.6V-Flash',
    maxInputTokens: 128000,
    maxOutputTokens: 32768,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 16384,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'glm-4.1v-thinking-flash',
    name: 'GLM-4.1V-Thinking-Flash',
    maxInputTokens: 64000,
    maxOutputTokens: 16384,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 8192,
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'codegeex-4',
    name: 'CodeGeeX-4',
    maxInputTokens: 128000,
    maxOutputTokens: 32768,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'big-pickle',
    name: 'Big Pickle',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'composer-2.5',
    overrides: [
      {
        matchers: ['api.x.ai'],
        config: {
          id: 'grok-composer-2.5-fast',
        },
      },
    ],
    name: 'Composer 2.5',
    maxInputTokens: 200000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-build-0.1',
    name: 'Grok Build 0.1',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-4.7',
    name: 'Grok 4.7',
    maxInputTokens: 500000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    presetTemplates: [
      reasoningEffort({
        supported: GROK_4_6_REASONING_EFFORTS,
        default: 'xhigh',
      }),
    ],
  },
  {
    id: 'grok-4.6',
    overrides: ['grok-4.6-latest'],
    name: 'Grok 4.6',
    maxInputTokens: 500000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    thinking: {
      type: 'enabled',
      effort: 'xhigh',
    },
    presetTemplates: [
      reasoningEffort({
        supported: GROK_4_6_REASONING_EFFORTS,
        default: 'xhigh',
      }),
    ],
  },
  {
    id: 'grok-4.5',
    overrides: ['grok-4.5-latest'],
    name: 'Grok 4.5',
    maxInputTokens: 500000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    presetTemplates: [
      reasoningEffort({
        supported: GROK_4_5_REASONING_EFFORTS,
        default: 'high',
      }),
    ],
  },
  {
    id: 'grok-4.3',
    name: 'Grok 4.3',
    maxInputTokens: 1000000,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    presetTemplates: [
      reasoningEffort({
        supported: GROK_4_3_REASONING_EFFORTS,
        default: 'high',
      }),
    ],
  },
  {
    id: 'grok-4.20-0309-reasoning',
    name: 'Grok 4.20 0309 (Reasoning)',
    overrides: [
      {
        matchers: ['openrouter.ai'],
        config: {
          id: 'x-ai/grok-4.20-beta',
          thinking: {
            type: 'enabled',
          },
        },
      },
    ],
    maxInputTokens: 2000000,
    maxOutputTokens: 1000000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-4.20-0309-non-reasoning',
    name: 'Grok 4.20 0309 (Non-Reasoning)',
    maxInputTokens: 2000000,
    maxOutputTokens: 1000000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-4-1-fast-reasoning',
    name: 'Grok 4.1 Fast (Reasoning)',
    maxInputTokens: 2000000,
    maxOutputTokens: 1000000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-4-1-fast-non-reasoning',
    name: 'Grok 4.1 Fast (Non-Reasoning)',
    maxInputTokens: 2000000,
    maxOutputTokens: 1000000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-code-fast-1',
    overrides: ['grok-code'],
    name: 'Grok Code Fast 1',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'grok-4',
    name: 'Grok 4',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'grok-4-fast-reasoning',
    name: 'Grok 4 Fast (Reasoning)',
    maxInputTokens: 2000000,
    maxOutputTokens: 1000000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-4-fast-non-reasoning',
    name: 'Grok 4 Fast (Non-Reasoning)',
    maxInputTokens: 2000000,
    maxOutputTokens: 1000000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'grok-3',
    name: 'Grok 3',
    maxInputTokens: 131072,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'grok-3-mini',
    name: 'Grok 3 Mini',
    maxInputTokens: 131072,
    maxOutputTokens: 65536,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'grok-2-vision',
    name: 'Grok 2 Vision',
    maxInputTokens: 32768,
    maxOutputTokens: 16384,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    // https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash
    id: 'gemini-3.8-flash',
    overrides: ['models/gemini-3.8-flash'],
    name: 'Gemini 3.8 Flash',
    maxInputTokens: 1048576,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_8_FLASH_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    id: 'gemini-3.7-flash',
    overrides: ['models/gemini-3.7-flash'],
    name: 'Gemini 3.7 Flash',
    maxInputTokens: 1048576,
    maxOutputTokens: 65535,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_FLASH_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    id: 'gemini-3.6-flash',
    overrides: ['models/gemini-3.6-flash'],
    name: 'Gemini 3.6 Flash',
    maxInputTokens: 1048576,
    maxOutputTokens: 65535,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_FLASH_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    id: 'gemini-3.5-flash-lite',
    overrides: ['models/gemini-3.5-flash-lite'],
    name: 'Gemini 3.5 Flash Lite',
    maxInputTokens: 1048576,
    maxOutputTokens: 65535,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_FLASH_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    id: 'gemini-3.5-flash',
    overrides: ['models/gemini-3.5-flash'],
    name: 'Gemini 3.5 Flash',
    maxInputTokens: 1048576,
    maxOutputTokens: 65535,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_FLASH_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    // https://ai.google.dev/gemini-api/docs/models/gemini-4-argon
    id: 'gemini-4-argon',
    overrides: ['models/gemini-4-argon'],
    name: 'Gemini 4 Argon',
    maxInputTokens: 1048576,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'medium',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_4_REASONING_EFFORTS, 'medium'),
    ],
  },
  {
    id: 'gemini-3.1-pro-preview',
    overrides: [
      'models/gemini-3.1-pro-preview',
      'gemini-3.1-pro',
      'models/gemini-3.1-pro',
      'gemini-3.1-pro-preview-customtools',
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'google/gemini-3.1-pro-preview',
        },
      },
    ],
    name: 'Gemini 3.1 Pro Preview',
    maxInputTokens: 1048576,
    maxOutputTokens: 65535,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_1_PRO_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gemini-3.1-flash-lite-preview',
    overrides: [
      'models/gemini-3.1-flash-lite-preview',
      'gemini-3.1-flash-lite',
      'models/gemini-3.1-flash-lite',
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'google/gemini-3.1-flash-lite-preview',
        },
      },
    ],
    name: 'Gemini 3.1 Flash Lite Preview',
    maxInputTokens: 1048576,
    maxOutputTokens: 65535,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_FLASH_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gemini-3-pro-preview',
    overrides: [
      'models/gemini-3-pro-preview',
      'gemini-3-pro',
      'models/gemini-3-pro',
    ],
    name: 'Gemini 3 Pro Preview',
    maxInputTokens: 1048576,
    maxOutputTokens: 65535,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_PRO_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gemini-3-flash-preview',
    overrides: [
      'models/gemini-3-flash-preview',
      'gemini-3-flash',
      'models/gemini-3-flash',
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'google/gemini-3-flash-preview',
        },
      },
    ],
    name: 'Gemini 3 Flash Preview',
    maxInputTokens: 1048576,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiReasoningEffort(GEMINI_3_FLASH_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'gemini-2.5-pro',
    overrides: ['models/gemini-2.5-pro'],
    name: 'Gemini 2.5 Pro',
    maxInputTokens: 1048576,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiBudgetReasoningEffort(GEMINI_2_5_PRO_REASONING_BUDGETS),
    ],
  },
  {
    id: 'gemini-2.5-flash',
    overrides: ['models/gemini-2.5-flash'],
    name: 'Gemini 2.5 Flash',
    maxInputTokens: 1048576,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'auto',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiBudgetReasoningEffort(GEMINI_2_5_FLASH_REASONING_BUDGETS, {
        includeNone: true,
      }),
    ],
  },
  {
    id: 'gemini-2.5-flash-lite',
    overrides: ['models/gemini-2.5-flash-lite'],
    name: 'Gemini 2.5 Flash-Lite',
    maxInputTokens: 1048576,
    maxOutputTokens: 65536,
    stream: true,
    thinking: {
      type: 'disabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [
      geminiBudgetReasoningEffort(GEMINI_2_5_FLASH_REASONING_BUDGETS, {
        includeNone: true,
        defaultEffort: 'none',
      }),
    ],
  },
  {
    id: 'gemini-2.0-flash',
    overrides: [
      'models/gemini-2.0-flash',
      'gemini-2.0-flash-001',
      'models/gemini-2.0-flash-001',
      'gemini-2.0-flash-exp',
      'models/gemini-2.0-flash-exp',
    ],
    name: 'Gemini 2.0 Flash',
    maxInputTokens: 1048576,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gemini-2.0-flash-lite',
    overrides: [
      'models/gemini-2.0-flash-lite',
      'gemini-2.0-flash-lite-001',
      'models/gemini-2.0-flash-lite-001',
    ],
    name: 'Gemini 2.0 Flash-Lite',
    maxInputTokens: 1048576,
    maxOutputTokens: 8192,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'gemma-4-31b-it',
    overrides: ['models/gemma-4-31b-it', 'gemma-4-31b', 'models/gemma-4-31b'],
    name: 'Gemma 4 31B',
    maxInputTokens: 256000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'gemma-4-26b-a4b-it',
    overrides: [
      'models/gemma-4-26b-a4b-it',
      'gemma-4-26b-a4b',
      'models/gemma-4-26b-a4b',
    ],
    name: 'Gemma 4 26B A4B',
    maxInputTokens: 256000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'gemma-4-e4b-it',
    overrides: ['models/gemma-4-e4b-it', 'gemma-4-e4b', 'models/gemma-4-e4b'],
    name: 'Gemma 4 E4B',
    maxInputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'gemma-4-e2b-it',
    overrides: ['models/gemma-4-e2b-it', 'gemma-4-e2b', 'models/gemma-4-e2b'],
    name: 'Gemma 4 E2B',
    maxInputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    presetTemplates: [thinkingMode()],
  },
  {
    id: 'hy4-preview',
    name: 'Hy4 Preview',
    maxInputTokens: 1000000,
    maxOutputTokens: 64000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [
      openAiReasoningEffort(TENCENT_HY4_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'hy3',
    name: 'Hy3',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    presetTemplates: [
      openAiReasoningEffort(TENCENT_HY3_REASONING_EFFORTS, 'high'),
    ],
  },
  {
    id: 'hunyuan-2.0-thinking-20251109',
    overrides: ['hunyuan-2.0-think'],
    name: 'HY 2.0 Think',
    maxInputTokens: 128000,
    maxOutputTokens: 64000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'hunyuan-2.0-instruct-20251111',
    overrides: ['hunyuan-2.0-instruct'],
    name: 'HY 2.0 Instruct',
    maxInputTokens: 128000,
    maxOutputTokens: 16000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'hunyuan-vision-1.5-instruct',
    name: 'HY Vision 1.5 Instruct',
    maxInputTokens: 24000,
    maxOutputTokens: 16000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'LongCat-2.0',
    name: 'LongCat 2.0',
    maxInputTokens: 1000000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'LongCat-Flash-Chat',
    name: 'LongCat Flash Chat',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'LongCat-Flash-Thinking',
    name: 'LongCat Flash Thinking',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 64000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'LongCat-Flash-Thinking-2601',
    name: 'LongCat Flash Thinking 2601',
    maxInputTokens: 256000,
    maxOutputTokens: 128000,
    stream: true,
    thinking: {
      type: 'enabled',
      budgetTokens: 64000,
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'LongCat-Flash-Lite',
    name: 'LongCat Flash Lite',
    maxInputTokens: 320000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'kat-coder-pro-v2.5',
    name: 'KAT-Coder-Pro V2.5',
    maxInputTokens: 256000,
    maxOutputTokens: 80000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'kat-coder-air-v2.5',
    name: 'KAT-Coder-Air V2.5',
    maxInputTokens: 256000,
    maxOutputTokens: 80000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'kat-coder-pro-v2',
    name: 'KAT-Coder-Pro V2',
    maxInputTokens: 256000,
    maxOutputTokens: 80000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'kat-coder-pro-v1',
    overrides: [
      {
        matchers: ['api.cline.bot'],
        config: {
          id: 'kwaipilot/kat-coder-pro',
        },
      },
    ],
    name: 'KAT-Coder-Pro V1',
    maxInputTokens: 256000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'kat-coder-exp-72b-1010',
    name: 'KAT-Coder-Exp-72B-1010',
    maxInputTokens: 128000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'kat-coder-air-v1',
    name: 'KAT-Coder-Air V1',
    maxInputTokens: 128000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'step-1-8k',
    name: 'Step 1 8k',
    maxInputTokens: 8000,
    maxOutputTokens: 8000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'step-1-32k',
    name: 'Step 1 32k',
    maxInputTokens: 32000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'step-1-128k',
    name: 'Step 1 128k',
    maxInputTokens: 128000,
    maxOutputTokens: 128000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'step-1-256k',
    name: 'Step 1 256k',
    maxInputTokens: 256000,
    maxOutputTokens: 256000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'step-2-16k',
    name: 'Step 2 16k',
    maxInputTokens: 16000,
    maxOutputTokens: 16000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'step-2-16k-exp',
    name: 'Step 2 16k Exp',
    maxInputTokens: 16000,
    maxOutputTokens: 16000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: false,
    },
  },
  {
    id: 'step-2-mini',
    name: 'Step 2 Mini',
    maxInputTokens: 32000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
  },
  {
    id: 'step-1o-turbo-vision',
    name: 'Step 1o Turbo Vision',
    maxInputTokens: 32000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'step-1o-vision-32k',
    name: 'Step 1o Vision 32k',
    maxInputTokens: 32000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
  },
  {
    id: 'step-1v-8k',
    name: 'Step 1v 8k',
    maxInputTokens: 8000,
    maxOutputTokens: 8000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'step-1v-32k',
    name: 'Step 1v 32k',
    maxInputTokens: 32000,
    maxOutputTokens: 32000,
    stream: true,
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
  },
  {
    id: 'step-3',
    name: 'Step 3',
    maxInputTokens: 65536,
    maxOutputTokens: undefined,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
    extraBody: {
      reasoning_format: 'general',
    },
  },
  {
    id: 'step-3.5-flash',
    name: 'Step 3.5 Flash',
    maxInputTokens: 256000,
    maxOutputTokens: undefined,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    extraBody: {
      reasoning_format: 'general',
    },
  },
  {
    id: 'step-5-preview',
    name: 'Step 5 Preview',
    maxInputTokens: 1000000,
    maxOutputTokens: 1000000,
    stream: true,
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
    presetTemplates: [reasoningEffort(['high', 'medium', 'low'])],
    capabilities: {
      toolCalling: true,
      imageInput: true,
    },
    extraBody: {
      reasoning_format: 'general',
    },
  },
  {
    id: 'step-r1-v-mini',
    name: 'Step R1 V Mini',
    maxInputTokens: 100000,
    maxOutputTokens: undefined,
    stream: true,
    thinking: {
      type: 'enabled',
    },
    capabilities: {
      toolCalling: false,
      imageInput: true,
    },
    extraBody: {
      reasoning_format: 'general',
    },
  },
  {
    id: 'nemotron-3-super-120b-a12b',
    name: 'Nemotron 3 Super 120B A12B',
    overrides: ['nvidia/nemotron-3-super-120b-a12b'],
    maxInputTokens: 262144,
    maxOutputTokens: 32768,
    capabilities: {
      toolCalling: true,
      imageInput: false,
    },
    thinking: {
      type: 'enabled',
      effort: 'high',
    },
  },
] as const satisfies readonly WellKnownModelConfig[];
export const WELL_KNOWN_MODELS: readonly WellKnownModelConfig[] =
  _WELL_KNOWN_MODELS;

type WellKnownModelPrimaryId = (typeof _WELL_KNOWN_MODELS)[number]['id'];
type OverrideToAltId<O> = O extends string
  ? O
  : O extends { config: { id: infer Id } }
    ? Id extends string
      ? Id
      : never
    : never;

type WellKnownModelOverrideId =
  (typeof _WELL_KNOWN_MODELS)[number] extends infer M
    ? M extends { overrides: readonly (infer O)[] }
      ? OverrideToAltId<O>
      : never
    : never;

export type WellKnownModelId =
  | WellKnownModelPrimaryId
  | WellKnownModelOverrideId;

/**
 * Well-known model configuration with additional matching options
 */
interface WellKnownModelConfig extends ModelConfig {
  /**
   * Overrides:
   * - `string`: alternative model id (alias) for matching
   * - `{ matchers, config }`: provider-specific override (first match wins)
   */
  overrides?: readonly (WellKnownModelOverride | string)[];
}

type WellKnownModelOverrideChecker = (provider: ProviderConfig) => boolean;

interface WellKnownModelOverride {
  /** Provider matchers - any match triggers this override */
  matchers: (ProviderPattern | WellKnownModelOverrideChecker)[];
  /** Override configuration fields (including id) */
  config: Partial<ModelConfig>;
}

/**
 * Get all alternative IDs (including `overrides` string entries and `override.config.id`).
 */
export function getAlternativeIds(model: WellKnownModelConfig): string[] {
  if (!model.overrides) return [];

  const ids: string[] = [];
  for (const override of model.overrides) {
    if (typeof override === 'string') {
      ids.push(override);
      continue;
    }

    const overrideId = override.config.id;
    if (typeof overrideId === 'string' && overrideId.trim()) {
      ids.push(overrideId);
    }
  }
  return ids;
}

function getProviderOverrides(
  model: WellKnownModelConfig,
): WellKnownModelOverride[] {
  if (!model.overrides) return [];
  return model.overrides.filter(
    (o): o is WellKnownModelOverride => typeof o !== 'string',
  );
}

function findMatchingOverride(
  overrides: WellKnownModelOverride[],
  provider: ProviderConfig,
): WellKnownModelOverride | undefined {
  return overrides.find((override) =>
    override.matchers.some((matcher) => {
      if (typeof matcher === 'function') {
        return matcher(provider);
      }
      return matchProvider(provider.baseUrl, matcher);
    }),
  );
}

/**
 * Check if two IDs match using includes-based comparison
 * Returns the matched ID length if matched, 0 otherwise
 */
function getMatchScore(apiModelId: string, knownId: string): number {
  const lowerApi = apiModelId.toLowerCase();
  const lowerKnown = knownId.toLowerCase();

  // Exact match gets highest score
  if (lowerApi === lowerKnown) {
    return Infinity;
  }

  // Check if one includes the other
  if (lowerApi.includes(lowerKnown) || lowerKnown.includes(lowerApi)) {
    // Score based on the length of the matched known ID
    // Longer matches are more specific and should be preferred
    return knownId.length;
  }

  return 0;
}

/**
 * Get all IDs to match against for a model (primary ID + alternative IDs from overrides)
 */
function getAllMatchableIds(model: WellKnownModelConfig): string[] {
  const ids = [model.id];
  ids.push(...getAlternativeIds(model));
  return ids;
}

/**
 * Calculate the best match score for a model against an API model ID
 * Considers both primary ID and override-based alternative IDs
 */
function calculateBestMatchScore(
  apiModelId: string,
  model: WellKnownModelConfig,
): number {
  const allIds = getAllMatchableIds(model);
  let bestScore = 0;

  for (const id of allIds) {
    const score = getMatchScore(apiModelId, id);
    if (score > bestScore) {
      bestScore = score;
    }
  }

  return bestScore;
}

/**
 * Find the best matching well-known model for a given API model ID
 * Uses includes-based filtering and selects the most similar match
 * Supports matching against both primary ID and override-based alternative IDs
 */
export function findBestMatchingWellKnownModel(
  apiModelId: string,
): WellKnownModelConfig | undefined {
  // Filter models that have at least one matching ID
  const candidates = WELL_KNOWN_MODELS.filter(
    (model) => calculateBestMatchScore(apiModelId, model) > 0,
  );

  if (candidates.length === 0) {
    return undefined;
  }

  // Find the most similar match (highest score)
  let bestMatch = candidates[0];
  let bestScore = calculateBestMatchScore(apiModelId, bestMatch);

  for (let i = 1; i < candidates.length; i++) {
    const score = calculateBestMatchScore(apiModelId, candidates[i]);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = candidates[i];
    }
  }

  return bestMatch;
}

/**
 * Merge API model with well-known model configuration
 * API model fields take precedence over well-known fields
 */
export function mergeWithWellKnownModel(
  apiModel: ModelConfig,
  provider?: ProviderConfig,
): ModelConfig {
  const wellKnown = findBestMatchingWellKnownModel(apiModel.id);

  const defaultConfig: Partial<ModelConfig> = {
    capabilities: { toolCalling: true },
  };

  if (!wellKnown) {
    return mergeModelConfig(defaultConfig, apiModel);
  }

  const { overrides: _overrides, ...wellKnownBase } = wellKnown;
  let baseConfig: ModelConfig = { ...wellKnownBase };

  if (provider && _overrides) {
    const providerOverrides = getProviderOverrides(wellKnown);
    const matchedOverride = findMatchingOverride(providerOverrides, provider);
    if (matchedOverride) {
      baseConfig = mergeModelConfig(baseConfig, matchedOverride.config);
    }
  }

  return mergeModelConfig(
    mergeModelConfig(defaultConfig, baseConfig),
    apiModel,
  );
}

/**
 * Merge API model with well-known model configuration
 * API model fields take precedence over well-known fields
 */
export function mergeWithWellKnownModels(
  apiModels: ModelConfig[],
  provider?: ProviderConfig,
): ModelConfig[] {
  return apiModels.map((model) => mergeWithWellKnownModel(model, provider));
}

export function normalizeWellKnownConfigs(
  models: readonly WellKnownModelConfig[],
  declaredIds?: Map<string, string>,
  provider?: ProviderConfig,
): ModelConfig[] {
  return models.map(({ overrides, ...config }) => {
    let finalConfig: ModelConfig = { ...config };
    let finalId = config.id;

    if (provider && overrides) {
      const providerOverrides = getProviderOverrides({ ...config, overrides });
      const matchedOverride = findMatchingOverride(providerOverrides, provider);

      if (matchedOverride) {
        finalConfig = mergeModelConfig(finalConfig, matchedOverride.config);
        if (matchedOverride.config.id) {
          finalId = matchedOverride.config.id;
        }
      }
    }

    const declaredId = declaredIds?.get(config.id);
    if (declaredId) {
      finalId = declaredId;
    }

    return { ...finalConfig, id: finalId };
  });
}
