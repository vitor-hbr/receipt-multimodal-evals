import type { ReceiptData, EvaluationResult } from '@/lib/types';

const TOLERANCE = 0.01;

/**
 * Check if sum of transactions + service charge + tax + rounding - discount_on_total equals grand_total
 */
export function evaluateSumValidation(data: ReceiptData): EvaluationResult {
  try {
    const transactionSum = data.transactions.reduce(
      (sum, transaction) => sum + transaction.totalPrice,
      0
    );

    let calculatedTotal = transactionSum;
    const components: string[] = [`transactions: ${transactionSum.toFixed(2)}`];

    if (data.serviceCharge !== null) {
      calculatedTotal += data.serviceCharge;
      components.push(`service: ${data.serviceCharge.toFixed(2)}`);
    }

    if (data.tax !== null) {
      calculatedTotal += data.tax;
      components.push(`tax: ${data.tax.toFixed(2)}`);
    }

    if (data.rounding !== null) {
      calculatedTotal += data.rounding;
      components.push(`rounding: ${data.rounding.toFixed(2)}`);
    }

    // Subtract absolute value of discount_on_total if present
    if (data.discountOnTotal !== null) {
      const discountAmount = Math.abs(data.discountOnTotal);
      calculatedTotal -= discountAmount;
      components.push(`discount: -${discountAmount.toFixed(2)}`);
    }

    const difference = Math.abs(calculatedTotal - data.grandTotal);
    const passed = difference <= TOLERANCE;

    let message = `Calculated total: ${calculatedTotal.toFixed(2)} (${components.join(' + ')}), Grand total: ${data.grandTotal.toFixed(2)}`;
    if (!passed) {
      message += ` (difference: ${difference.toFixed(2)})`;
    }

    return {
      checkName: 'sum_validation',
      passed,
      message,
      expectedValue: data.grandTotal,
      actualValue: calculatedTotal,
    };
  } catch (error) {
    return {
      checkName: 'sum_validation',
      passed: false,
      message: `Error during sum validation: ${error instanceof Error ? error.message : String(error)}`,
      expectedValue: null,
      actualValue: null,
    };
  }
}
