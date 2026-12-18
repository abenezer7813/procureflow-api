import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnalyzableRequest, Recommendation, RequestAnalysis, RiskLevel } from './interfaces/request-analysis.interface.js';

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly config: ConfigService) {}

  async analyzeRequest(request: AnalyzableRequest): Promise<RequestAnalysis> {
    if (!this.isEnabled()) {
      return this.fallback(request);
    }

    try {
      return await this.analyzeWithAi(request);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(`AI analysis failed, using fallback: ${message}`);
      return this.fallback(request);
    }
  }

  private isEnabled(): boolean {
    const enabled = this.config.get<string>('AI_ENABLED') ?? 'true';
    const apiKey = this.config.get<string>('AI_API_KEY');
    return enabled.toLowerCase() !== 'false' && !!apiKey;
  }

  private async analyzeWithAi(request: AnalyzableRequest): Promise<RequestAnalysis> {
    const baseUrl = (this.config.get<string>('AI_BASE_URL') ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    const apiKey = this.config.getOrThrow<string>('AI_API_KEY');
    const model = this.config.get<string>('AI_MODEL') ?? 'gpt-4o-mini';
    const timeoutMs = Number(this.config.get<string>('AI_TIMEOUT_MS') ?? 8000);

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a procurement risk assistant. Return ONLY JSON with keys: ' +
              'summary (string), riskLevel ("low"|"medium"|"high"), flags (string[]), ' +
              'recommendation ("approve"|"review"|"reject"). Be concise and factual.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              id: request.id,
              title: request.title,
              status: request.status,
              totalAmount: request.totalAmount,
              supplierId: request.supplierId ?? null,
              items: request.items,
            }),
          },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      throw new Error(`AI provider responded with ${response.status}`);
    }

    const data = (await response.json()) as ChatCompletionResponse;
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('AI response missing content');

    const parsed = JSON.parse(content) as unknown;
    return this.normalize(parsed, request);
  }

  private normalize(value: unknown, request: AnalyzableRequest): RequestAnalysis {
    if (!value || typeof value !== 'object') return this.fallback(request);

    const v = value as Record<string, unknown>;
    const riskLevel = this.asRiskLevel(v.riskLevel) ?? 'medium';
    const recommendation = this.asRecommendation(v.recommendation) ?? 'review';
    const flags = Array.isArray(v.flags)
      ? v.flags.filter((f): f is string => typeof f === 'string' && f.trim().length > 0).slice(0, 8)
      : [];
    const summary =
      typeof v.summary === 'string' && v.summary.trim().length > 0
        ? v.summary.trim()
        : this.defaultSummary(request);

    return { summary, riskLevel, flags, recommendation, source: 'ai' };
  }

  private fallback(request: AnalyzableRequest): RequestAnalysis {
    const flags: string[] = [];
    if (!request.supplierId) flags.push('No supplier selected');
    if (request.totalAmount >= 5000) flags.push('High total amount (>= 5000)');
    if (request.items.some((item) => item.quantity >= 20)) flags.push('Large line-item quantity');
    if (request.items.length > 5) flags.push('Many line items');

    const riskLevel: RiskLevel = request.totalAmount >= 5000 || flags.length >= 2 ? 'high' : flags.length === 1 ? 'medium' : 'low';
    const recommendation: Recommendation = riskLevel === 'high' ? 'review' : 'approve';

    return {
      summary: this.defaultSummary(request),
      riskLevel,
      flags,
      recommendation,
      source: 'fallback',
    };
  }

  private defaultSummary(request: AnalyzableRequest): string {
    return `Request "${request.title}" has ${request.items.length} item(s) totaling ${request.totalAmount}.`;
  }

  private asRiskLevel(value: unknown): RiskLevel | null {
    return value === 'low' || value === 'medium' || value === 'high' ? value : null;
  }

  private asRecommendation(value: unknown): Recommendation | null {
    return value === 'approve' || value === 'review' || value === 'reject' ? value : null;
  }
}
