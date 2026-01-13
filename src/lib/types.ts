/**
 * Core TypeScript types for the receipt evaluation system
 */

export type EvaluationCheckName =
  | 'sum_validation'
  | 'positive_values'
  | 'subtotal_consistency'
  | 'unit_price_accuracy'
  | 'grand_total_calculation'
  | 'data_completeness';

export interface Transaction {
  itemName: string;
  quantity: number;
  unitPrice: number;
  unitDiscount: number | null;
  totalPrice: number;
}

export interface ReceiptData {
  transactions: Transaction[];
  subtotal: number | null;
  serviceCharge: number | null;
  tax: number | null;
  rounding: number | null;
  discountOnTotal: number | null;
  grandTotal: number;
}

export interface EvaluationResult {
  checkName: EvaluationCheckName;
  passed: boolean;
  message: string;
  expectedValue: number | null;
  actualValue: number | null;
}

export interface ReceiptEvaluationResult {
  receiptId: string;
  imagePath: string;
  extractionSuccessful: boolean;
  extractionError: string | null;
  extractedData: ReceiptData | null;
  evaluations: EvaluationResult[];
  retryAttempted: boolean;
  overallPassed: boolean;
  passRate: number;
  firstAttemptData?: ReceiptData | null;
  firstAttemptEvaluations?: EvaluationResult[];
}

export interface EvaluationStatistics {
  passed: number;
  total: number;
  passRate: number;
}

export interface RunSummary {
  totalReceipts: number;
  successfulExtractions: number;
  extractionSuccessRate: number;
  overallPassed: number;
  overallPassRate: number;
  evaluationStatistics: Record<EvaluationCheckName, EvaluationStatistics>;
  timestamp: string;
}

export interface RunMetadata {
  runId: string;
  runName: string | null;
  timestamp: string;
  totalReceipts: number;
  dataDirectory: string;
  resultsDirectory: string;
}

export interface EvaluationRun {
  runId: string;
  metadata: RunMetadata;
  summary: RunSummary;
  results: ReceiptEvaluationResult[];
}

// JSON format types (snake_case for backward compatibility with Python-generated files)
export interface TransactionJson {
  item_name: string;
  quantity: number;
  unit_price: number;
  unit_discount: number | null;
  total_price: number;
}

export interface ReceiptDataJson {
  transactions: TransactionJson[];
  subtotal: number | null;
  service_charge: number | null;
  tax: number | null;
  rounding: number | null;
  discount_on_total: number | null;
  grand_total: number;
}

export interface EvaluationResultJson {
  check_name: string;
  passed: boolean;
  message: string;
  expected_value: number | null;
  actual_value: number | null;
}

export interface ReceiptEvaluationResultJson {
  receipt_id: string;
  image_path: string;
  extraction_successful: boolean;
  extraction_error: string | null;
  extracted_data: ReceiptDataJson | null;
  evaluations: EvaluationResultJson[];
  retry_attempted: boolean;
  overall_passed: boolean;
  pass_rate: number;
  first_attempt_data?: ReceiptDataJson | null;
  first_attempt_evaluations?: EvaluationResultJson[];
}

export interface RunSummaryJson {
  total_receipts: number;
  successful_extractions: number;
  extraction_success_rate: number;
  overall_passed: number;
  overall_pass_rate: number;
  evaluation_statistics: Record<string, {
    passed: number;
    total: number;
    pass_rate: number;
  }>;
  timestamp: string;
}

export interface RunMetadataJson {
  run_id: string;
  run_name: string | null;
  timestamp: string;
  total_receipts: number;
  data_directory: string;
  results_directory: string;
}

// API Response types
export interface ApiError {
  error: string;
  details?: string;
}

export interface ListRunsResponse {
  runs: RunMetadata[];
}

export interface GetRunResponse {
  metadata: RunMetadata;
  summary: RunSummary;
  results: ReceiptEvaluationResult[];
}

export interface StartEvaluationResponse {
  runId: string;
  status: 'started';
}

export interface DeleteRunResponse {
  success: boolean;
  runId: string;
}

// SSE Event types for streaming
export interface EvaluationProgressEvent {
  type: 'progress';
  current: number;
  total: number;
  receiptId: string;
  status: 'processing' | 'completed' | 'failed';
}

export interface EvaluationCompleteEvent {
  type: 'complete';
  runId: string;
  summary: RunSummary;
}

export interface EvaluationErrorEvent {
  type: 'error';
  error: string;
}

export type EvaluationStreamEvent =
  | EvaluationProgressEvent
  | EvaluationCompleteEvent
  | EvaluationErrorEvent;
