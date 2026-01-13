import type { ReceiptData, EvaluationResult } from '@/lib/types';

const TOLERANCE = 0.01;

/**
 * Verify subtotal + service_charge + tax + rounding - discount_on_total = grand_total
 */
export function evaluateGrandTotalCalculation(data: ReceiptData): EvaluationResult {
  try {
    let calculatedTotal = 0.0;
    const components: string[] = [];

    if (data.subtotal !== null) {
      calculatedTotal += data.subtotal;
      components.push(`subtotal: ${data.subtotal}`);
    } else {
      // If no subtotal, use sum of transactions
      const transactionSum = data.transactions.reduce(
        (sum, transaction) => sum + transaction.totalPrice,
        0
      );
      calculatedTotal += transactionSum;
      components.push(`transaction sum: ${transactionSum}`);
    }

    if (data.serviceCharge !== null) {
      calculatedTotal += data.serviceCharge;
      components.push(`service: ${data.serviceCharge}`);
    }

    if (data.tax !== null) {
      calculatedTotal += data.tax;
      components.push(`tax: ${data.tax}`);
    }

    if (data.rounding !== null) {
      calculatedTotal += data.rounding;
      components.push(`rounding: ${data.rounding}`);
    }

    // Subtract absolute value of discount_on_total if present
    if (data.discountOnTotal !== null) {
      const discountAmount = Math.abs(data.discountOnTotal);
      calculatedTotal -= discountAmount;
      components.push(`discount: -${discountAmount.toFixed(2)}`);
    }

    const difference = Math.abs(calculatedTotal - data.grandTotal);
    const passed = difference <= TOLERANCE;

    let message = `Calculated: ${calculatedTotal.toFixed(2)} (${components.join(' + ')}), Grand total: ${data.grandTotal.toFixed(2)}`;
    if (!passed) {
      message += ` (difference: ${difference.toFixed(2)})`;
    }

    return {
      checkName: 'grand_total_calculation',
      passed,
      message,
      expectedValue: data.grandTotal,
      actualValue: calculatedTotal,
    };
  } catch (error) {
    return {
      checkName: 'grand_total_calculation',
      passed: false,
      message: `Error during grand total calculation check: ${error instanceof Error ? error.message : String(error)}`,
      expectedValue: null,
      actualValue: null,
    };
  }
}
