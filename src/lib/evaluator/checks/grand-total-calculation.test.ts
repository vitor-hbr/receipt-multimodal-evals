import { describe, it, expect } from 'vitest';
import { evaluateGrandTotalCalculation } from './grand-total-calculation';
import type { ReceiptData } from '@/lib/types';

describe('evaluateGrandTotalCalculation', () => {
  it('should pass when grand total equals subtotal + charges', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: 100,
      serviceCharge: 10,
      tax: 15,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 125, // 100 + 10 + 15 = 125
    };

    const result = evaluateGrandTotalCalculation(data);
    expect(result.passed).toBe(true);
    expect(result.checkName).toBe('grand_total_calculation');
  });

  it('should use transaction sum when subtotal is null', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 50, unitDiscount: null, totalPrice: 50 },
        { itemName: 'Item 2', quantity: 1, unitPrice: 50, unitDiscount: null, totalPrice: 50 },
      ],
      subtotal: null, // No subtotal
      serviceCharge: 10,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 110, // 50 + 50 + 10 = 110
    };

    const result = evaluateGrandTotalCalculation(data);
    expect(result.passed).toBe(true);
    expect(result.message).toContain('transaction sum');
  });

  it('should correctly handle rounding', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: 100,
      serviceCharge: null,
      tax: null,
      rounding: -0.45,
      discountOnTotal: null,
      grandTotal: 99.55, // 100 - 0.45 = 99.55
    };

    const result = evaluateGrandTotalCalculation(data);
    expect(result.passed).toBe(true);
  });

  it('should correctly handle discount on total', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: 100,
      serviceCharge: 10,
      tax: 10,
      rounding: null,
      discountOnTotal: 20,
      grandTotal: 100, // 100 + 10 + 10 - 20 = 100
    };

    const result = evaluateGrandTotalCalculation(data);
    expect(result.passed).toBe(true);
  });

  it('should fail when grand total calculation is incorrect', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: 100,
      serviceCharge: 10,
      tax: 10,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 150, // Should be 120
    };

    const result = evaluateGrandTotalCalculation(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('difference');
  });

  it('should handle all components together', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 100, unitDiscount: null, totalPrice: 100 },
      ],
      subtotal: 100,
      serviceCharge: 10,
      tax: 11,
      rounding: -0.50,
      discountOnTotal: 5,
      grandTotal: 115.50, // 100 + 10 + 11 - 0.50 - 5 = 115.50
    };

    const result = evaluateGrandTotalCalculation(data);
    expect(result.passed).toBe(true);
  });
});
