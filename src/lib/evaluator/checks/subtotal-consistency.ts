import type { ReceiptData, EvaluationResult } from '@/lib/types';

const TOLERANCE = 0.01;

/**
 * Verify sum of transactions equals subtotal when present
 */
export function evaluateSubtotalConsistency(data: ReceiptData): EvaluationResult {
  try {
    if (data.subtotal === null) {
      return {
        checkName: 'subtotal_consistency',
        passed: true,
        message: 'No subtotal present, check skipped',
        expectedValue: null,
        actualValue: null,
      };
    }

    const transactionSum = data.transactions.reduce(
      (sum, transaction) => sum + transaction.totalPrice,
      0
    );

    const difference = Math.abs(transactionSum - data.subtotal);
    const passed = difference <= TOLERANCE;

    let message = `Transaction sum: ${transactionSum.toFixed(2)}, Subtotal: ${data.subtotal.toFixed(2)}`;
    if (!passed) {
      message += ` (difference: ${difference.toFixed(2)})`;
    }

    return {
      checkName: 'subtotal_consistency',
      passed,
      message,
      expectedValue: data.subtotal,
      actualValue: transactionSum,
    };
  } catch (error) {
    return {
      checkName: 'subtotal_consistency',
      passed: false,
      message: `Error during subtotal consistency check: ${error instanceof Error ? error.message : String(error)}`,
      expectedValue: null,
      actualValue: null,
    };
  }
}
