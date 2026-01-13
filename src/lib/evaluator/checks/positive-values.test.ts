import { describe, it, expect } from 'vitest';
import { evaluatePositiveValues } from './positive-values';
import type { ReceiptData } from '@/lib/types';

describe('evaluatePositiveValues', () => {
  it('should pass when all values are positive', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 2, unitPrice: 10, unitDiscount: null, totalPrice: 20 },
      ],
      subtotal: 20,
      serviceCharge: 2,
      tax: 2,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 24,
    };

    const result = evaluatePositiveValues(data);
    expect(result.passed).toBe(true);
    expect(result.checkName).toBe('positive_values');
    expect(result.message).toBe('All values are positive');
  });

  it('should fail when transaction total_price is negative', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: -10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 10,
    };

    const result = evaluatePositiveValues(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Transaction 1 total_price');
  });

  it('should fail when transaction unit_price is negative', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: -10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 10,
    };

    const result = evaluatePositiveValues(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Transaction 1 unit_price');
  });

  it('should fail when grand_total is negative', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: -10,
    };

    const result = evaluatePositiveValues(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Grand total');
  });

  it('should allow negative rounding (not checked)', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: -0.50, // Negative rounding is allowed
      discountOnTotal: null,
      grandTotal: 9.50,
    };

    const result = evaluatePositiveValues(data);
    expect(result.passed).toBe(true);
  });

  it('should allow negative discount (not checked)', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: -5, // Negative discount is allowed
      grandTotal: 5,
    };

    const result = evaluatePositiveValues(data);
    expect(result.passed).toBe(true);
  });
});
