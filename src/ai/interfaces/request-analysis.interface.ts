export type RiskLevel = 'low' | 'medium' | 'high';
export type Recommendation = 'approve' | 'review' | 'reject';

export interface RequestAnalysis {
  summary: string;
  riskLevel: RiskLevel;
  flags: string[];
  recommendation: Recommendation;
  source: 'ai' | 'fallback';
}

export interface AnalyzableRequest {
  id: string;
  title: string;
  status: string;
  totalAmount: number;
  supplierId?: string;
  items: Array<{ description: string; quantity: number; unitPrice: number }>;
}
