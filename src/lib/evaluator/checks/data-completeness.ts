import type { ReceiptData, EvaluationResult } from '@/lib/types';

/**
 * Check for missing required fields
 */
export function evaluateDataCompleteness(data: ReceiptData): EvaluationResult {
  try {
    const missingFields: string[] = [];

    // Check required fields
    if (!data.transactions || data.transactions.length === 0) {
      missingFields.push('transactions (empty list)');
    }

    if (data.grandTotal === null || data.grandTotal === undefined) {
      missingFields.push('grand_total');
    }

    // Check transaction completeness
    data.transactions.forEach((transaction, i) => {
      if (!transaction.itemName || transaction.itemName.trim() === '') {
        missingFields.push(`Transaction ${i + 1} item_name`);
      }
      if (transaction.quantity === null || transaction.quantity === undefined) {
        missingFields.push(`Transaction ${i + 1} quantity`);
      }
      if (transaction.unitPrice === null || transaction.unitPrice === undefined) {
        missingFields.push(`Transaction ${i + 1} unit_price`);
      }
      if (transaction.totalPrice === null || transaction.totalPrice === undefined) {
        missingFields.push(`Transaction ${i + 1} total_price`);
      }
    });

    const passed = missingFields.length === 0;
    const message = passed
      ? 'All required fields present'
      : `Missing fields: ${missingFields.join(', ')}`;

    return {
      checkName: 'data_completeness',
      passed,
      message,
      expectedValue: null,
      actualValue: null,
    };
  } catch (error) {
    return {
      checkName: 'data_completeness',
      passed: false,
      message: `Error during data completeness check: ${error instanceof Error ? error.message : String(error)}`,
      expectedValue: null,
      actualValue: null,
    };
  }
}
