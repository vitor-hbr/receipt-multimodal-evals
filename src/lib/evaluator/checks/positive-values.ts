import type { ReceiptData, EvaluationResult } from '@/lib/types';

/**
 * Ensure all monetary values (except rounding and discount) are positive
 */
export function evaluatePositiveValues(data: ReceiptData): EvaluationResult {
  try {
    const negativeValues: string[] = [];

    // Check transaction values
    data.transactions.forEach((transaction, i) => {
      if (transaction.totalPrice < 0) {
        negativeValues.push(`Transaction ${i + 1} total_price: ${transaction.totalPrice}`);
      }
      if (transaction.unitPrice < 0) {
        negativeValues.push(`Transaction ${i + 1} unit_price: ${transaction.unitPrice}`);
      }
      if (transaction.quantity < 0) {
        negativeValues.push(`Transaction ${i + 1} quantity: ${transaction.quantity}`);
      }
    });

    // Check receipt totals (excluding rounding and discount which can be negative)
    if (data.subtotal !== null && data.subtotal < 0) {
      negativeValues.push(`Subtotal: ${data.subtotal}`);
    }
    if (data.serviceCharge !== null && data.serviceCharge < 0) {
      negativeValues.push(`Service charge: ${data.serviceCharge}`);
    }
    if (data.tax !== null && data.tax < 0) {
      negativeValues.push(`Tax: ${data.tax}`);
    }
    if (data.grandTotal < 0) {
      negativeValues.push(`Grand total: ${data.grandTotal}`);
    }

    const passed = negativeValues.length === 0;
    const message = passed
      ? 'All values are positive'
      : `Negative values found: ${negativeValues.join(', ')}`;

    return {
      checkName: 'positive_values',
      passed,
      message,
      expectedValue: null,
      actualValue: null,
    };
  } catch (error) {
    return {
      checkName: 'positive_values',
      passed: false,
      message: `Error during positive values check: ${error instanceof Error ? error.message : String(error)}`,
      expectedValue: null,
      actualValue: null,
    };
  }
}
