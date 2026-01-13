import { describe, it, expect } from 'vitest';
import { evaluateSubtotalConsistency } from './subtotal-consistency';
import type { ReceiptData } from '@/lib/types';

describe('evaluateSubtotalConsistency', () => {
  it('should pass when no subtotal is present', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 10,
    };

    const result = evaluateSubtotalConsistency(data);
    expect(result.passed).toBe(true);
    expect(result.checkName).toBe('subtotal_consistency');
    expect(result.message).toContain('skipped');
  });

  it('should pass when transaction sum equals subtotal', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 2, unitPrice: 10, unitDiscount: null, totalPrice: 20 },
        { itemName: 'Item 2', quantity: 1, unitPrice: 30, unitDiscount: null, totalPrice: 30 },
      ],
      subtotal: 50, // 20 + 30 = 50
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 50,
    };

    const result = evaluateSubtotalConsistency(data);
    expect(result.passed).toBe(true);
    expect(result.expectedValue).toBe(50);
    expect(result.actualValue).toBe(50);
  });

  it('should pass within tolerance', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10.005 },
      ],
      subtotal: 10.01, // Within 0.01 tolerance
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 10.01,
    };

    const result = evaluateSubtotalConsistency(data);
    expect(result.passed).toBe(true);
  });

  it('should fail when transaction sum does not equal subtotal', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
        { itemName: 'Item 2', quantity: 1, unitPrice: 20, unitDiscount: null, totalPrice: 20 },
      ],
      subtotal: 40, // Should be 30
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 40,
    };

    const result = evaluateSubtotalConsistency(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('difference');
    expect(result.expectedValue).toBe(40);
    expect(result.actualValue).toBe(30);
  });
});
