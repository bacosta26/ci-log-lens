export interface AnalysisResult {
  rootCause: string;
  suggestedFix: string[];
  relevantLines: string[];
  confidence: "Low" | "Medium" | "High";
  estimatedTime: string;
}

export type AnalyzeLogResult =
  | { success: true; data: AnalysisResult }
  | { success: false; error: string };
