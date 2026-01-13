import type {
  ReceiptData,
  ReceiptDataJson,
  Transaction,
  TransactionJson,
  EvaluationResult,
  EvaluationResultJson,
  ReceiptEvaluationResult,
  ReceiptEvaluationResultJson,
  RunSummary,
  RunSummaryJson,
  RunMetadata,
  RunMetadataJson,
  EvaluationCheckName,
} from '@/lib/types';

/**
 * Convert snake_case JSON transaction to camelCase
 */
export function transactionFromJson(json: TransactionJson): Transaction {
  return {
    itemName: json.item_name,
    quantity: json.quantity,
    unitPrice: json.unit_price,
    unitDiscount: json.unit_discount,
    totalPrice: json.total_price,
  };
}

/**
 * Convert camelCase transaction to snake_case JSON
 */
export function transactionToJson(transaction: Transaction): TransactionJson {
  return {
    item_name: transaction.itemName,
    quantity: transaction.quantity,
    unit_price: transaction.unitPrice,
    unit_discount: transaction.unitDiscount,
    total_price: transaction.totalPrice,
  };
}

/**
 * Convert snake_case JSON receipt data to camelCase
 */
export function receiptDataFromJson(json: ReceiptDataJson): ReceiptData {
  return {
    transactions: json.transactions.map(transactionFromJson),
    subtotal: json.subtotal,
    serviceCharge: json.service_charge,
    tax: json.tax,
    rounding: json.rounding,
    discountOnTotal: json.discount_on_total,
    grandTotal: json.grand_total,
  };
}

/**
 * Convert camelCase receipt data to snake_case JSON
 */
export function receiptDataToJson(data: ReceiptData): ReceiptDataJson {
  return {
    transactions: data.transactions.map(transactionToJson),
    subtotal: data.subtotal,
    service_charge: data.serviceCharge,
    tax: data.tax,
    rounding: data.rounding,
    discount_on_total: data.discountOnTotal,
    grand_total: data.grandTotal,
  };
}

/**
 * Convert snake_case JSON evaluation result to camelCase
 */
export function evaluationResultFromJson(json: EvaluationResultJson): EvaluationResult {
  return {
    checkName: json.check_name as EvaluationCheckName,
    passed: json.passed,
    message: json.message,
    expectedValue: json.expected_value,
    actualValue: json.actual_value,
  };
}

/**
 * Convert camelCase evaluation result to snake_case JSON
 */
export function evaluationResultToJson(result: EvaluationResult): EvaluationResultJson {
  return {
    check_name: result.checkName,
    passed: result.passed,
    message: result.message,
    expected_value: result.expectedValue,
    actual_value: result.actualValue,
  };
}

/**
 * Convert snake_case JSON receipt evaluation result to camelCase
 */
export function receiptEvaluationResultFromJson(
  json: ReceiptEvaluationResultJson
): ReceiptEvaluationResult {
  return {
    receiptId: json.receipt_id,
    imagePath: json.image_path,
    extractionSuccessful: json.extraction_successful,
    extractionError: json.extraction_error,
    extractedData: json.extracted_data ? receiptDataFromJson(json.extracted_data) : null,
    evaluations: json.evaluations.map(evaluationResultFromJson),
    retryAttempted: json.retry_attempted,
    overallPassed: json.overall_passed,
    passRate: json.pass_rate,
    firstAttemptData: json.first_attempt_data ? receiptDataFromJson(json.first_attempt_data) : undefined,
    firstAttemptEvaluations: json.first_attempt_evaluations?.map(evaluationResultFromJson),
  };
}

/**
 * Convert camelCase receipt evaluation result to snake_case JSON
 */
export function receiptEvaluationResultToJson(
  result: ReceiptEvaluationResult
): ReceiptEvaluationResultJson {
  const json: ReceiptEvaluationResultJson = {
    receipt_id: result.receiptId,
    image_path: result.imagePath,
    extraction_successful: result.extractionSuccessful,
    extraction_error: result.extractionError,
    extracted_data: result.extractedData ? receiptDataToJson(result.extractedData) : null,
    evaluations: result.evaluations.map(evaluationResultToJson),
    retry_attempted: result.retryAttempted,
    overall_passed: result.overallPassed,
    pass_rate: result.passRate,
  };

  if (result.retryAttempted) {
    if (result.firstAttemptData) {
      json.first_attempt_data = receiptDataToJson(result.firstAttemptData);
    }
    if (result.firstAttemptEvaluations) {
      json.first_attempt_evaluations = result.firstAttemptEvaluations.map(evaluationResultToJson);
    }
  }

  return json;
}

/**
 * Convert snake_case JSON run summary to camelCase
 */
export function runSummaryFromJson(json: RunSummaryJson): RunSummary {
  const evaluationStatistics: Record<EvaluationCheckName, { passed: number; total: number; passRate: number }> = {
    sum_validation: { passed: 0, total: 0, passRate: 0 },
    positive_values: { passed: 0, total: 0, passRate: 0 },
    subtotal_consistency: { passed: 0, total: 0, passRate: 0 },
    unit_price_accuracy: { passed: 0, total: 0, passRate: 0 },
    grand_total_calculation: { passed: 0, total: 0, passRate: 0 },
    data_completeness: { passed: 0, total: 0, passRate: 0 },
  };

  for (const [key, value] of Object.entries(json.evaluation_statistics)) {
    const checkName = key as EvaluationCheckName;
    if (evaluationStatistics[checkName]) {
      evaluationStatistics[checkName] = {
        passed: value.passed,
        total: value.total,
        passRate: value.pass_rate,
      };
    }
  }

  return {
    totalReceipts: json.total_receipts,
    successfulExtractions: json.successful_extractions,
    extractionSuccessRate: json.extraction_success_rate,
    overallPassed: json.overall_passed,
    overallPassRate: json.overall_pass_rate,
    evaluationStatistics,
    timestamp: json.timestamp,
  };
}

/**
 * Convert camelCase run summary to snake_case JSON
 */
export function runSummaryToJson(summary: RunSummary): RunSummaryJson {
  const evaluationStatistics: Record<string, { passed: number; total: number; pass_rate: number }> = {};

  for (const [key, value] of Object.entries(summary.evaluationStatistics)) {
    evaluationStatistics[key] = {
      passed: value.passed,
      total: value.total,
      pass_rate: value.passRate,
    };
  }

  return {
    total_receipts: summary.totalReceipts,
    successful_extractions: summary.successfulExtractions,
    extraction_success_rate: summary.extractionSuccessRate,
    overall_passed: summary.overallPassed,
    overall_pass_rate: summary.overallPassRate,
    evaluation_statistics: evaluationStatistics,
    timestamp: summary.timestamp,
  };
}

/**
 * Convert snake_case JSON run metadata to camelCase
 */
export function runMetadataFromJson(json: RunMetadataJson): RunMetadata {
  return {
    runId: json.run_id,
    runName: json.run_name,
    timestamp: json.timestamp,
    totalReceipts: json.total_receipts,
    dataDirectory: json.data_directory,
    resultsDirectory: json.results_directory,
  };
}

/**
 * Convert camelCase run metadata to snake_case JSON
 */
export function runMetadataToJson(metadata: RunMetadata): RunMetadataJson {
  return {
    run_id: metadata.runId,
    run_name: metadata.runName,
    timestamp: metadata.timestamp,
    total_receipts: metadata.totalReceipts,
    data_directory: metadata.dataDirectory,
    results_directory: metadata.resultsDirectory,
  };
}
