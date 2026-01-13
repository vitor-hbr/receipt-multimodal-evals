import type { ReceiptData, EvaluationResult } from '@/lib/types';

const TOLERANCE = 0.01;

/**
 * Check (unit_price - unit_discount) * quantity = total_price for each transaction
 */
export function evaluateUnitPriceAccuracy(data: ReceiptData): EvaluationResult {
  try {
    const errors: string[] = [];

    data.transactions.forEach((transaction, i) => {
      // Calculate effective unit price after discount
      let effectiveUnitPrice = transaction.unitPrice;
      if (transaction.unitDiscount !== null) {
        // Subtract absolute value of discount from unit price
        effectiveUnitPrice -= Math.abs(transaction.unitDiscount);
      }

      const expectedTotal = effectiveUnitPrice * transaction.quantity;
      const difference = Math.abs(expectedTotal - transaction.totalPrice);

      if (difference > TOLERANCE) {
        if (transaction.unitDiscount !== null) {
          errors.push(
            `Transaction ${i + 1} (${transaction.itemName}): ` +
            `(${transaction.unitPrice} - ${Math.abs(transaction.unitDiscount)}) × ${transaction.quantity} = ${expectedTotal.toFixed(2)}, ` +
            `but total_price is ${transaction.totalPrice.toFixed(2)}`
          );
        } else {
          errors.push(
            `Transaction ${i + 1} (${transaction.itemName}): ` +
            `${transaction.unitPrice} × ${transaction.quantity} = ${expectedTotal.toFixed(2)}, ` +
            `but total_price is ${transaction.totalPrice.toFixed(2)}`
          );
        }
      }
    });

    const passed = errors.length === 0;
    const message = passed
      ? 'All unit price calculations are correct'
      : `Errors: ${errors.join('; ')}`;

    return {
      checkName: 'unit_price_accuracy',
      passed,
      message,
      expectedValue: null,
      actualValue: null,
    };
  } catch (error) {
    return {
      checkName: 'unit_price_accuracy',
      passed: false,
      message: `Error during unit price accuracy check: ${error instanceof Error ? error.message : String(error)}`,
      expectedValue: null,
      actualValue: null,
    };
  }
}
