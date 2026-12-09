import { getBaseModelId } from '../model-id-utils';
import type { ProviderHttpLogger, RequestLogger } from '../logger';
import { t } from '../i18n';
import * as vscode from 'vscode';
import { Agent } from 'undici';
import type { Dispatcher } from 'undici';
import type { AuthTokenInfo } from '../auth/types';
import {
  ChatRequestTrace,
  CopilotUsage,
  ModelConfig,
  PerformanceTrace,
  ProviderConfig,
} from '../types';
import {
  bodyInitToLoggableValue,
  DEFAULT_CHAT_RETRY_CONFIG,
  DEFAULT_NORMAL_RETRY_CONFIG,
  FetchMode,
  fetchWithRetry,
  headersInitToRecord,
  normalizeBaseUrlInput,
  normalizeRawBaseUrlInput,
  runWhenResponseBodySettles,
  type RetryConfig,
} from '../utils';
import { FeatureId, FEATURES, PROVIDER_TYPES } from './definitions';
import { ApiProvider } from './interface';
import { ENCRYPTED_THINKING_PLACEHOLDER, ProviderPattern } from './types';

export function createProvider(provider: ProviderConfig): ApiProvider {
  const definition = PROVIDER_TYPES[provider.type];
  if (!definition) {
    throw new Error(`Unsupported provider type: ${provider.type}`);
  }
  return new definition.class(provider);
}

/**
 * Match a URL against a provider pattern.
 * @param url The URL to match
 * @param pattern The pattern to match against (string with wildcards or RegExp)
 * @returns true if the URL matches the pattern
 */
export function matchProvider(url: string, pattern: ProviderPattern): boolean {
  if (pattern instanceof RegExp) {
    return pattern.test(url);
  }

  const escapeRegExp = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const wildcardToRegExp = (value: string): RegExp => {
    const regexBody = escapeRegExp(value).replace(/\\\*/g, '.*');
    return new RegExp(`^${regexBody}$`);
  };

  const parseUrlLike = (input: string): URL | undefined => {
    try {
      return new URL(input);
    } catch {
      try {
        return new URL(`https://${input}`);
      } catch {
        return undefined;
      }
    }
  };

  const parsedUrl = parseUrlLike(url);
  if (!parsedUrl) {
    return false;
  }

  // Parse string pattern: [protocol?]host[path?]
  const protocolMatch = pattern.match(/^(https?:\/\/)(.*)$/i);
  const rawProtocol = protocolMatch?.[1]?.toLowerCase();
  const requiredProtocol =
    rawProtocol === 'http://'
      ? 'http:'
      : rawProtocol === 'https://'
        ? 'https:'
        : undefined;

  const rest = protocolMatch ? protocolMatch[2] : pattern;
  const slashIndex = rest.indexOf('/');
  const hostPattern = (slashIndex === -1 ? rest : rest.slice(0, slashIndex))
    .trim()
    .toLowerCase();
  const pathPattern = slashIndex === -1 ? undefined : rest.slice(slashIndex);

  // 1) Protocol
  if (requiredProtocol && parsedUrl.protocol !== requiredProtocol) {
    return false;
  }

  // 2) Host (and optional port)
  const hostname = parsedUrl.hostname.toLowerCase();
  const hostWithPort = parsedUrl.port
    ? `${hostname}:${parsedUrl.port}`
    : hostname;

  const hostPatternHasWildcard = hostPattern.includes('*');
  const hostPatternIncludesPort = hostPattern.includes(':');

  const hostTarget = hostPatternIncludesPort ? hostWithPort : hostname;

  const hostMatches = hostPatternHasWildcard
    ? wildcardToRegExp(hostPattern).test(hostTarget)
    : hostPatternIncludesPort
      ? hostWithPort === hostPattern
      : hostname === hostPattern;

  if (!hostMatches) {
    return false;
  }

  // 3) Path
  if (!pathPattern) {
    // Host-only patterns match subpaths.
    return true;
  }

  const urlPath = parsedUrl.pathname;
  if (!pathPattern.includes('*')) {
    return urlPath === pathPattern;
  }

  return wildcardToRegExp(pathPattern).test(urlPath);
}

export function matchModelId(id: string, patterns: string[]): boolean {
  return patterns.some((v) => id.toLowerCase().startsWith(v.toLowerCase()));
}

export function matchModelFamily(family: string, patterns: string[]): boolean {
  return patterns.some((v) => family.toLowerCase().startsWith(v.toLowerCase()));
}

const EXTENSION_ID = 'SmallMain.vscode-unify-chat-provider';
let cachedUnifiedUserAgent: string | undefined;

export function getUnifiedUserAgent(): string {
  if (cachedUnifiedUserAgent) {
    return cachedUnifiedUserAgent;
  }

  const version =
    vscode.extensions.getExtension(EXTENSION_ID)?.packageJSON?.version;

  cachedUnifiedUserAgent =
    typeof version === 'string' && version.trim()
      ? `ucp/${version.trim()}`
      : 'ucp/0.0.0';

  return cachedUnifiedUserAgent;
}

export function setUserAgentHeader(
  headers: Record<string, string | null>,
  userAgent: string,
): void {
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === 'user-agent') {
      return;
    }
  }
  headers['User-Agent'] = userAgent;
}

/**
 * Check if a feature is supported by a specific model and provider.
 * @param featureId The feature ID to check
 * @param model The model configuration
 * @param provider The provider configuration
 * @returns true if the feature is supported
 */
export function isFeatureSupported(
  featureId: FeatureId,
  provider: ProviderConfig,
  model: ModelConfig,
): boolean {
  const feature = FEATURES[featureId];
  if (!feature) {
    return false;
  }

  const {
    supportedModels,
    supportedFamilys,
    customCheckers,
    supportedProviders,
  } = feature;

  // Check custom checkers first - if any returns true, feature is supported
  if (customCheckers?.some((checker) => checker(model, provider))) {
    return true;
  }

  // Check supported providers
  if (
    supportedProviders?.some((pattern) =>
      matchProvider(provider.baseUrl, pattern),
    )
  ) {
    return true;
  }

  // Check supported models
  const baseId = getBaseModelId(model.id);
  if (supportedModels && matchModelId(baseId, supportedModels)) {
    return true;
  }

  // Check supported families
  const family = model.family ?? baseId;
  if (supportedFamilys && matchModelFamily(family, supportedFamilys)) {
    return true;
  }

  return false;
}

/**
 * Check whether a feature is enabled for a provider URL only.
 */
export function isFeatureSupportedByProvider(
  featureId: FeatureId,
  provider: ProviderConfig,
): boolean {
  const feature = FEATURES[featureId];
  if (!feature) {
    return false;
  }

  const { supportedProviders } = feature;

  if (
    supportedProviders?.some((pattern) =>
      matchProvider(provider.baseUrl, pattern),
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Build a base URL with optional pattern stripping or suffix ensuring.
 */
export function buildBaseUrl(
  baseUrl: string,
  options?: {
    stripPattern?: RegExp;
    ensureSuffix?: string;
    /** Skip adding ensureSuffix if URL matches this pattern */
    skipSuffixIfMatch?: RegExp;
    /** Preserve user input except surrounding whitespace and URL validity checks. */
    useRawBaseUrl?: boolean;
  },
): string {
  if (options?.useRawBaseUrl) {
    return normalizeRawBaseUrlInput(baseUrl);
  }

  const normalized = normalizeBaseUrlInput(baseUrl);

  if (options?.stripPattern && options.stripPattern.test(normalized)) {
    return normalized.replace(options.stripPattern, '');
  }

  if (options?.ensureSuffix) {
    // Skip if URL already matches the skip pattern (e.g., /v\d+$)
    if (options.skipSuffixIfMatch?.test(normalized)) {
      return normalized;
    }
    if (!normalized.endsWith(options.ensureSuffix)) {
      return `${normalized}${options.ensureSuffix}`;
    }
  }

  return normalized;
}

export function getToken(info: AuthTokenInfo | undefined): string | undefined {
  if (!info || info.kind === 'none') {
    return undefined;
  }
  return info.token;
}

export function getTokenType(
  info: AuthTokenInfo | undefined,
): string | undefined {
  if (!info || info.kind === 'none') {
    return undefined;
  }
  return info.tokenType;
}

/**
 * Merge multiple header objects into one, and resolve placeholders in values.
 */
export function mergeHeaders(
  apiKey: string | undefined,
  ...sources: (Record<string, string> | undefined)[]
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const source of sources) {
    if (source) {
      Object.assign(result, source);
    }
  }

  applyHeaderValuePlaceholders(result, { APIKEY: apiKey });

  return result;
}

export function resolveOpenAIServiceTier(
  provider: ProviderConfig,
  model: ModelConfig,
): 'auto' | 'default' | 'flex' | 'scale' | 'priority' | undefined {
  const serviceTier = model.serviceTier ?? provider.serviceTier;

  switch (serviceTier) {
    case 'auto':
      return 'auto';
    case 'standard':
      return 'default';
    case 'flex':
      return 'flex';
    case 'scale':
      return 'scale';
    case 'priority':
      return 'priority';
    default:
      return undefined;
  }
}

export function resolveAnthropicServiceTier(
  provider: ProviderConfig,
  model: ModelConfig,
): 'auto' | 'standard_only' | undefined {
  const serviceTier = model.serviceTier ?? provider.serviceTier;

  switch (serviceTier) {
    case 'auto':
      return 'auto';
    case 'standard':
    case 'flex':
    case 'scale':
      return 'standard_only';
    default:
      return undefined;
  }
}

export function isAnthropicFastModeServiceTier(
  provider: ProviderConfig,
  model: ModelConfig,
): boolean {
  return (model.serviceTier ?? provider.serviceTier) === 'priority';
}

const HEADER_VALUE_PLACEHOLDER_PATTERN = /\$\{([A-Z0-9_]+)\}/g;

/**
 * Replace `${VARNAME}` placeholders in header values using provided variables.
 */
export function applyHeaderValuePlaceholders(
  headers: Record<string, string>,
  variables: Record<string, string | undefined>,
): void {
  for (const [key, value] of Object.entries(headers)) {
    const replaced = value.replace(
      HEADER_VALUE_PLACEHOLDER_PATTERN,
      (match: string, variableName: string): string => {
        const replacement = variables[variableName];
        return replacement !== undefined ? replacement : match;
      },
    );
    if (replaced !== value) {
      headers[key] = replaced;
    }
  }
}

/**
 * Estimate token count for text (rough approximation: ~4 characters per token).
 */
export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4);
}

function normalizeTokenCount(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.trunc(value));
}

export function createCopilotUsage(
  promptTokens: number | null | undefined,
  completionTokens: number | null | undefined,
  cachedPromptTokens: number | null | undefined = 0,
): CopilotUsage {
  const prompt = normalizeTokenCount(promptTokens);
  const completion = normalizeTokenCount(completionTokens);

  return {
    prompt_tokens: prompt,
    completion_tokens: completion,
    total_tokens: prompt + completion,
    prompt_tokens_details: {
      cached_tokens: normalizeTokenCount(cachedPromptTokens),
    },
  };
}

/**
 * Process usage information and update performance trace.
 */
export function processUsage(
  requestTrace: ChatRequestTrace,
  logger: RequestLogger,
  usage: CopilotUsage,
): void {
  const performanceTrace = requestTrace.performance;
  if (usage.completion_tokens > 0) {
    performanceTrace.tps =
      (usage.completion_tokens /
        (Date.now() - (performanceTrace.tts + performanceTrace.ttf))) *
      1000;
  } else {
    performanceTrace.tps = NaN;
  }
  requestTrace.usage = usage;
  logger.usage(usage);
}

/**
 * Create a function to record the first token timing.
 */
export function createFirstTokenRecorder(
  performanceTrace: PerformanceTrace,
): () => void {
  let recorded = false;
  return () => {
    if (!recorded) {
      performanceTrace.ttft =
        Date.now() - (performanceTrace.tts + performanceTrace.ttf);
      recorded = true;
    }
  };
}

/**
 * Error thrown when a provider terminates a response with an abnormal
 * stop/finish reason (e.g. refusal, content filter, safety block, or token
 * limit truncation). Surfacing it as an error lets the user see the real
 * cause instead of a silently empty response.
 */
export class AbnormalStopReasonError extends Error {
  constructor(
    readonly stopReason: string,
    readonly details?: string,
  ) {
    super(
      details
        ? t(
            'The response ended abnormally (stop reason: "{0}"): {1}',
            stopReason,
            details,
          )
        : t('The response ended abnormally (stop reason: "{0}").', stopReason),
    );
    this.name = 'AbnormalStopReasonError';
  }
}

/**
 * Parse tool arguments from a JSON string.
 * If parsing fails, returns a special object to help the model correct itself.
 */
export function parseToolArguments(
  json: string,
  type: 'feedback' | 'loose' | 'throw' = 'feedback',
): object {
  const trimmed = json.trim();
  if (!trimmed) {
    return {};
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed === 'object' && parsed !== null) {
      return parsed;
    }
    throw new Error('Parsed JSON is not an object');
  } catch (err) {
    switch (type) {
      case 'feedback':
        return {
          INVALID_JSON: json,
        };

      case 'loose':
        return {};

      case 'throw':
        throw new Error(
          `Failed to parse tool arguments JSON: ${(err as Error).message}`,
        );
    }
  }
}

function isToolSchemaRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeToolSchemaType(value: unknown): string | undefined {
  const normalize = (input: string): string | undefined => {
    const trimmed = input.trim().toLowerCase();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  if (typeof value === 'string') {
    return normalize(value);
  }

  if (!Array.isArray(value)) {
    return undefined;
  }

  for (const item of value) {
    if (typeof item !== 'string') {
      continue;
    }

    const normalized = normalize(item);
    if (normalized && normalized !== 'null') {
      return normalized;
    }
  }

  return undefined;
}

function appendToolSchemaDescription(
  target: Record<string, unknown>,
  hint: string,
): void {
  const trimmed = hint.trim();
  if (!trimmed) {
    return;
  }

  const current = target['description'];
  if (typeof current === 'string' && current.trim()) {
    if (!current.includes(trimmed)) {
      target['description'] = `${current.trim()} (${trimmed})`;
    }
    return;
  }

  target['description'] = trimmed;
}

function readToolSchemaRequiredNames(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is string => typeof item === 'string' && item.trim() !== '',
  );
}

function isToolSchemaMapKey(key: string): boolean {
  return (
    key === '$defs' ||
    key === 'definitions' ||
    key === 'dependentSchemas' ||
    key === 'patternProperties' ||
    key === 'properties'
  );
}

function isToolSchemaOrBooleanKey(key: string): boolean {
  return key === 'additionalProperties' || key === 'unevaluatedProperties';
}

function normalizeToolSchemaOrBoolean(
  value: unknown,
): Record<string, unknown> | boolean | undefined {
  if (typeof value === 'boolean') {
    return value;
  }

  const normalized = normalizeToolSchemaValue(value);
  if (typeof normalized === 'boolean') {
    return normalized;
  }

  return isToolSchemaRecord(normalized) ? normalized : undefined;
}

function normalizeToolSchemaMap(
  value: unknown,
): Record<string, unknown> | undefined {
  if (!isToolSchemaRecord(value)) {
    return undefined;
  }

  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    const normalized = normalizeToolSchemaOrBoolean(child);
    if (normalized !== undefined) {
      out[key] = normalized;
    }
  }

  return out;
}

function normalizeToolSchemaItems(
  value: unknown,
):
  | Record<string, unknown>
  | boolean
  | Array<Record<string, unknown> | boolean>
  | undefined {
  if (Array.isArray(value)) {
    const items = value
      .map((item) => normalizeToolSchemaOrBoolean(item))
      .filter(
        (item): item is Record<string, unknown> | boolean => item !== undefined,
      );

    return items.length > 0 ? items : undefined;
  }

  return normalizeToolSchemaOrBoolean(value);
}

function mergeToolSchemaRequired(
  target: Record<string, unknown>,
  incoming: Record<string, unknown>,
): void {
  const required = new Set<string>([
    ...readToolSchemaRequiredNames(target['required']),
    ...readToolSchemaRequiredNames(incoming['required']),
  ]);

  if (required.size > 0) {
    target['required'] = Array.from(required);
  } else {
    delete target['required'];
  }
}

function intersectToolSchemaRequired(
  schemas: readonly Record<string, unknown>[],
): string[] {
  if (schemas.length === 0) {
    return [];
  }

  let intersection = new Set<string>(
    readToolSchemaRequiredNames(schemas[0]['required']),
  );

  for (const schema of schemas.slice(1)) {
    const current = new Set<string>(
      readToolSchemaRequiredNames(schema['required']),
    );
    intersection = new Set(
      Array.from(intersection).filter((name) => current.has(name)),
    );
  }

  return Array.from(intersection);
}

function mergeToolSchemaProperties(
  target: Record<string, unknown>,
  incoming: Record<string, unknown>,
): void {
  const incomingProperties = incoming['properties'];
  if (!isToolSchemaRecord(incomingProperties)) {
    return;
  }

  const targetProperties = isToolSchemaRecord(target['properties'])
    ? { ...target['properties'] }
    : {};

  target['properties'] = {
    ...targetProperties,
    ...incomingProperties,
  };
}

function mergeToolSchemaRecord(
  target: Record<string, unknown>,
  incoming: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...target };

  const incomingDescription = incoming['description'];
  if (typeof incomingDescription === 'string') {
    appendToolSchemaDescription(merged, incomingDescription);
  }

  mergeToolSchemaProperties(merged, incoming);
  mergeToolSchemaRequired(merged, incoming);

  for (const [key, value] of Object.entries(incoming)) {
    if (
      key === 'description' ||
      key === 'properties' ||
      key === 'required' ||
      key in merged
    ) {
      continue;
    }

    merged[key] = value;
  }

  return merged;
}

function getToolSchemaKind(schema: Record<string, unknown>): string {
  const type = normalizeToolSchemaType(schema['type']);
  if (type) {
    return type;
  }
  if (isToolSchemaRecord(schema['properties'])) {
    return 'object';
  }
  if (schema['items'] !== undefined) {
    return 'array';
  }
  return 'unknown';
}

function isObjectLikeToolSchema(schema: Record<string, unknown>): boolean {
  return (
    getToolSchemaKind(schema) === 'object' ||
    isToolSchemaRecord(schema['properties'])
  );
}

function scoreToolSchemaVariant(schema: Record<string, unknown>): number {
  const kind = getToolSchemaKind(schema);
  if (kind === 'object') {
    return 3;
  }
  if (kind === 'array') {
    return 2;
  }
  if (kind !== 'null' && kind !== 'unknown') {
    return 1;
  }
  return 0;
}

function getToolSchemaUnionKey(
  value: Record<string, unknown>,
): 'anyOf' | 'oneOf' | undefined {
  const anyOf = value['anyOf'];
  if (Array.isArray(anyOf) && anyOf.length > 0) {
    return 'anyOf';
  }

  const oneOf = value['oneOf'];
  if (Array.isArray(oneOf) && oneOf.length > 0) {
    return 'oneOf';
  }

  return undefined;
}

function simplifyToolSchemaUnion(
  base: Record<string, unknown>,
  variants: readonly Record<string, unknown>[],
  unionKey: 'anyOf' | 'oneOf',
): Record<string, unknown> {
  const objectVariants = variants.filter(isObjectLikeToolSchema);
  const kinds = Array.from(
    new Set(variants.map((variant) => getToolSchemaKind(variant))),
  );
  const acceptsHint =
    kinds.length > 0 ? `Accepts: ${kinds.join(' | ')}` : undefined;

  if (objectVariants.length > 0) {
    const merged: Record<string, unknown> = { ...base, type: 'object' };

    for (const variant of objectVariants) {
      const description = variant['description'];
      if (typeof description === 'string') {
        appendToolSchemaDescription(merged, description);
      }
      mergeToolSchemaProperties(merged, variant);
    }

    const required = new Set<string>([
      ...readToolSchemaRequiredNames(base['required']),
      ...intersectToolSchemaRequired(objectVariants),
    ]);
    if (required.size > 0) {
      merged['required'] = Array.from(required);
    } else {
      delete merged['required'];
    }

    if (acceptsHint) {
      appendToolSchemaDescription(merged, acceptsHint);
    }
    appendToolSchemaDescription(merged, `${unionKey} schema simplified`);
    return merged;
  }

  let best: Record<string, unknown> | undefined;
  let bestScore = -1;
  for (const variant of variants) {
    const score = scoreToolSchemaVariant(variant);
    if (score > bestScore) {
      best = variant;
      bestScore = score;
    }
  }

  const merged = best ? mergeToolSchemaRecord(base, best) : { ...base };
  if (acceptsHint) {
    appendToolSchemaDescription(merged, acceptsHint);
  }
  appendToolSchemaDescription(merged, `${unionKey} schema simplified`);
  return merged;
}

function normalizeToolSchemaValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeToolSchemaValue(item));
  }

  if (!isToolSchemaRecord(value)) {
    return value;
  }

  const allOf = value['allOf'];
  if (Array.isArray(allOf) && allOf.length > 0) {
    let merged: Record<string, unknown> = {};

    for (const [key, child] of Object.entries(value)) {
      if (key === 'allOf') {
        continue;
      }
      merged[key] = normalizeToolSchemaValue(child);
    }

    for (const item of allOf) {
      const normalizedItem = normalizeToolSchemaValue(item);
      if (isToolSchemaRecord(normalizedItem)) {
        merged = mergeToolSchemaRecord(merged, normalizedItem);
      }
    }

    return normalizeToolSchemaValue(merged);
  }

  const unionKey = getToolSchemaUnionKey(value);
  if (unionKey) {
    const variantsRaw = value[unionKey];
    const variants = Array.isArray(variantsRaw)
      ? variantsRaw
          .map((item) => normalizeToolSchemaValue(item))
          .filter((item): item is Record<string, unknown> =>
            isToolSchemaRecord(item),
          )
      : [];
    const base: Record<string, unknown> = {};

    for (const [key, child] of Object.entries(value)) {
      if (key === unionKey) {
        continue;
      }
      base[key] = normalizeToolSchemaValue(child);
    }

    return normalizeToolSchemaValue(
      simplifyToolSchemaUnion(base, variants, unionKey),
    );
  }

  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (isToolSchemaMapKey(key)) {
      const normalizedMap = normalizeToolSchemaMap(child);
      if (normalizedMap !== undefined) {
        out[key] = normalizedMap;
      }
      continue;
    }

    if (isToolSchemaOrBooleanKey(key)) {
      const normalizedSchema = normalizeToolSchemaOrBoolean(child);
      if (normalizedSchema !== undefined) {
        out[key] = normalizedSchema;
      }
      continue;
    }

    if (key === 'items' || key === 'prefixItems') {
      const normalizedItems = normalizeToolSchemaItems(child);
      if (normalizedItems !== undefined) {
        out[key] = normalizedItems;
      }
      continue;
    }

    out[key] = normalizeToolSchemaValue(child);
  }

  const properties = out['properties'];
  const items = out['items'];
  const normalizedType = normalizeToolSchemaType(out['type']);

  if (items !== undefined) {
    out['type'] = 'array';
  } else if (isToolSchemaRecord(properties)) {
    out['type'] = 'object';
  } else if (normalizedType !== undefined) {
    out['type'] = normalizedType;
  } else {
    delete out['type'];
  }

  if (Array.isArray(out['required']) && isToolSchemaRecord(properties)) {
    const propertyNames = new Set(Object.keys(properties));
    const required = out['required'].filter(
      (item): item is string =>
        typeof item === 'string' && propertyNames.has(item),
    );

    if (required.length > 0) {
      out['required'] = required;
    } else {
      delete out['required'];
    }
  } else if (out['required'] !== undefined) {
    delete out['required'];
  }

  return out;
}

const ENCRYPTED_THINKING_LINE_PATTERN = new RegExp(
  `^[ \\t]*${ENCRYPTED_THINKING_PLACEHOLDER.replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&',
  )}[ \\t]*$`,
  'gm',
);

/**
 * Remove display-only encrypted thinking placeholders from a thinking text.
 *
 * VS Code merges the emitted thinking parts, so one value can hold several
 * placeholders plus real reasoning. Drop the whole text when only placeholders
 * remain and remove placeholder-only lines otherwise, keeping reasoning that
 * merely mentions the phrase.
 */
export function stripEncryptedThinkingPlaceholders(text: string): string {
  const remainder = text.split(ENCRYPTED_THINKING_PLACEHOLDER).join('').trim();
  if (remainder.length === 0) {
    return '';
  }

  return text.replace(ENCRYPTED_THINKING_LINE_PATTERN, '').trim();
}

export function normalizeToolInputSchema(
  schema: object | undefined,
): Record<string, unknown> {
  const normalized = normalizeToolSchemaValue(schema);
  const out = isToolSchemaRecord(normalized) ? { ...normalized } : {};
  const properties = isToolSchemaRecord(out['properties'])
    ? { ...out['properties'] }
    : {};
  const requiredRaw = out['required'];

  out['type'] = 'object';
  out['properties'] = properties;
  delete out['items'];

  if (Array.isArray(requiredRaw)) {
    const propertyNames = new Set(Object.keys(properties));
    const required = requiredRaw.filter(
      (item): item is string =>
        typeof item === 'string' && propertyNames.has(item),
    );

    if (required.length > 0) {
      out['required'] = required;
    } else {
      delete out['required'];
    }
  } else {
    delete out['required'];
  }

  return out;
}

/**
 * Options for creating a custom fetch function.
 */
export interface CreateCustomFetchOptions {
  connectionTimeoutMs: number;
  responseTimeoutMs?: number;
  logger?: ProviderHttpLogger;
  urlTransformer?: (url: string) => string;
  retryConfig?: RetryConfig;
  proxy?: ProviderConfig['proxy'];
  type: FetchMode;
  /**
   * Optional upstream abort signal (e.g. derived from VSCode CancellationToken).
   * Used as a fallback when the caller does not provide `init.signal`.
   */
  abortSignal?: AbortSignal;
}

const MAX_SAFE_FETCH_TIMEOUT_MS = 0x7fffffff;

function normalizeFetchTimeoutMs(
  timeoutMs: number | undefined,
): number | undefined {
  if (
    timeoutMs === undefined ||
    !Number.isFinite(timeoutMs) ||
    timeoutMs <= 0
  ) {
    return undefined;
  }

  return Math.min(Math.trunc(timeoutMs), MAX_SAFE_FETCH_TIMEOUT_MS);
}

/**
 * Create a custom fetch function with logging, retry, and timeout support.
 */
export function createCustomFetch(
  options: CreateCustomFetchOptions,
): typeof fetch {
  const {
    connectionTimeoutMs,
    responseTimeoutMs,
    logger,
    urlTransformer,
    retryConfig,
    proxy,
    type,
    abortSignal,
  } = options;
  const normalizedConnectionTimeoutMs =
    normalizeFetchTimeoutMs(connectionTimeoutMs);
  const normalizedResponseTimeoutMs =
    normalizeFetchTimeoutMs(responseTimeoutMs);
  let sharedDispatcher: Dispatcher | undefined;

  const getSharedDispatcher = (): Dispatcher | undefined => {
    if (normalizedResponseTimeoutMs === undefined) {
      return undefined;
    }

    sharedDispatcher ??= new Agent({
      ...(normalizedConnectionTimeoutMs !== undefined
        ? { connectTimeout: normalizedConnectionTimeoutMs }
        : {}),
      headersTimeout: normalizedResponseTimeoutMs,
      bodyTimeout: normalizedResponseTimeoutMs,
    });

    return sharedDispatcher;
  };

  const combineAbortSignals = (
    signals: Array<AbortSignal | null | undefined>,
  ): { signal?: AbortSignal; dispose: () => void; hasListeners: boolean } => {
    const activeSignals = Array.from(
      new Set(
        signals.filter((signal): signal is AbortSignal => signal != null),
      ),
    );

    if (activeSignals.length === 0) {
      return { signal: undefined, dispose: () => {}, hasListeners: false };
    }

    if (activeSignals.length === 1) {
      return {
        signal: activeSignals[0],
        dispose: () => {},
        hasListeners: false,
      };
    }

    const alreadyAborted = activeSignals.find((signal) => signal.aborted);
    if (alreadyAborted) {
      return { signal: alreadyAborted, dispose: () => {}, hasListeners: false };
    }

    const controller = new AbortController();
    const listeners = new Map<AbortSignal, () => void>();

    for (const signal of activeSignals) {
      const onAbort = (): void => {
        controller.abort(signal.reason);
      };
      listeners.set(signal, onAbort);
      signal.addEventListener('abort', onAbort, { once: true });
      // Avoid race: a signal might abort between initial aborted check and listener registration.
      if (signal.aborted) {
        controller.abort(signal.reason);
      }
    }

    const dispose = (): void => {
      for (const [signal, onAbort] of listeners.entries()) {
        signal.removeEventListener('abort', onAbort);
      }
    };

    return { signal: controller.signal, dispose, hasListeners: true };
  };

  return async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    let url = typeof input === 'string' ? input : input.toString();

    if (urlTransformer) {
      url = urlTransformer(url);
    }

    if (logger) {
      const requestHeaders = headersInitToRecord(init?.headers);
      logger.providerRequest({
        endpoint: url,
        method: init?.method,
        headers: requestHeaders,
        body: bodyInitToLoggableValue(init?.body, requestHeaders),
      });
    }

    const combined = combineAbortSignals([init?.signal, abortSignal]);
    let keepAbortLinkForResponseBody = false;
    try {
      const requestInit: RequestInit & { dispatcher?: Dispatcher } = {
        ...init,
        signal: combined.signal,
      };
      if (requestInit.dispatcher === undefined) {
        requestInit.dispatcher = getSharedDispatcher();
      }

      const response = await fetchWithRetry(url, {
        ...requestInit,
        logger,
        retryConfig:
          retryConfig ??
          (type === 'chat'
            ? DEFAULT_CHAT_RETRY_CONFIG
            : DEFAULT_NORMAL_RETRY_CONFIG),
        connectionTimeoutMs,
        proxy,
      });

      if (logger) {
        logger.providerResponseMeta(response);

        if (logger.providerResponseBody) {
          const contentType = response.headers.get('content-type') ?? '';
          const isStreaming =
            contentType.includes('text/event-stream') ||
            contentType.includes('ndjson');
          if (!isStreaming) {
            const cloned = response.clone();
            cloned.json().then(
              (body) => logger.providerResponseBody!(body),
              () => {},
            );
          }
        }
      }

      if (combined.hasListeners) {
        keepAbortLinkForResponseBody = true;
        return runWhenResponseBodySettles(response, combined.dispose);
      }

      return response;
    } finally {
      if (!keepAbortLinkForResponseBody) {
        combined.dispose();
      }
    }
  };
}
