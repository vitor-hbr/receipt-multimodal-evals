import { describe, it, expect } from 'vitest';
import { evaluateUnitPriceAccuracy } from './unit-price-accuracy';
import type { ReceiptData } from '@/lib/types';

describe('evaluateUnitPriceAccuracy', () => {
  it('should pass when all unit price calculations are correct', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 2, unitPrice: 10, unitDiscount: null, totalPrice: 20 },
        { itemName: 'Item 2', quantity: 3, unitPrice: 5, unitDiscount: null, totalPrice: 15 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 35,
    };

    const result = evaluateUnitPriceAccuracy(data);
    expect(result.passed).toBe(true);
    expect(result.checkName).toBe('unit_price_accuracy');
    expect(result.message).toBe('All unit price calculations are correct');
  });

  it('should pass with unit discount applied correctly', () => {
    const data: ReceiptData = {
      transactions: [
        {
          itemName: 'Item 1',
          quantity: 2,
          unitPrice: 10,
          unitDiscount: 2, // 10 - 2 = 8 per unit
          totalPrice: 16  // 8 * 2 = 16
        },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 16,
    };

    const result = evaluateUnitPriceAccuracy(data);
    expect(result.passed).toBe(true);
  });

  it('should pass with negative unit discount (takes absolute value)', () => {
    const data: ReceiptData = {
      transactions: [
        {
          itemName: 'Item 1',
          quantity: 2,
          unitPrice: 10,
          unitDiscount: -2, // abs(-2) = 2, so 10 - 2 = 8 per unit
          totalPrice: 16  // 8 * 2 = 16
        },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 16,
    };

    const result = evaluateUnitPriceAccuracy(data);
    expect(result.passed).toBe(true);
  });

  it('should fail when unit price calculation is incorrect', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 2, unitPrice: 10, unitDiscount: null, totalPrice: 25 }, // Should be 20
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 25,
    };

    const result = evaluateUnitPriceAccuracy(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Item 1');
    expect(result.message).toContain('10 × 2 = 20');
    expect(result.message).toContain('25');
  });

  it('should fail when unit discount calculation is incorrect', () => {
    const data: ReceiptData = {
      transactions: [
        {
          itemName: 'Discounted Item',
          quantity: 3,
          unitPrice: 20,
          unitDiscount: 5, // 20 - 5 = 15 per unit, 15 * 3 = 45
          totalPrice: 50  // Wrong! Should be 45
        },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 50,
    };

    const result = evaluateUnitPriceAccuracy(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Discounted Item');
    expect(result.message).toContain('(20 - 5)');
  });

  it('should pass within tolerance', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 3, unitPrice: 10.33, unitDiscount: null, totalPrice: 31 }, // 10.33 * 3 = 30.99
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 31,
    };

    const result = evaluateUnitPriceAccuracy(data);
    expect(result.passed).toBe(true);
  });
});
