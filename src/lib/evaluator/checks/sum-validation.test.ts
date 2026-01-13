import { describe, it, expect } from 'vitest';
import { evaluateSumValidation } from './sum-validation';
import type { ReceiptData } from '@/lib/types';

describe('evaluateSumValidation', () => {
  it('should pass when calculated total equals grand total', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 2, unitPrice: 10, unitDiscount: null, totalPrice: 20 },
        { itemName: 'Item 2', quantity: 1, unitPrice: 30, unitDiscount: null, totalPrice: 30 },
      ],
      subtotal: 50,
      serviceCharge: 5,
      tax: 5,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 60, // 50 + 5 + 5 = 60
    };

    const result = evaluateSumValidation(data);
    expect(result.passed).toBe(true);
    expect(result.checkName).toBe('sum_validation');
  });

  it('should pass when calculation matches within tolerance', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10.005, unitDiscount: null, totalPrice: 10.005 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 10.01, // Within 0.01 tolerance
    };

    const result = evaluateSumValidation(data);
    expect(result.passed).toBe(true);
  });

  it('should fail when calculated total differs from grand total', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 150, // Should be 100
    };

    const result = evaluateSumValidation(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('difference');
  });

  it('should correctly handle service charge, tax, and rounding', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: 100,
      serviceCharge: 10,
      tax: 15,
      rounding: -0.50,
      discountOnTotal: null,
      grandTotal: 124.50, // 100 + 10 + 15 - 0.50 = 124.50
    };

    const result = evaluateSumValidation(data);
    expect(result.passed).toBe(true);
  });

  it('should correctly handle discount on total', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: 20,
      grandTotal: 80, // 100 - 20 = 80
    };

    const result = evaluateSumValidation(data);
    expect(result.passed).toBe(true);
  });

  it('should handle negative discount values by taking absolute value', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: -20, // Negative discount
      grandTotal: 80, // 100 - abs(-20) = 80
    };

    const result = evaluateSumValidation(data);
    expect(result.passed).toBe(true);
  });
});
