import { describe, it, expect } from 'vitest';
import { evaluateDataCompleteness } from './data-completeness';
import type { ReceiptData } from '@/lib/types';

describe('evaluateDataCompleteness', () => {
  it('should pass when all required fields are present', () => {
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

    const result = evaluateDataCompleteness(data);
    expect(result.passed).toBe(true);
    expect(result.checkName).toBe('data_completeness');
    expect(result.message).toBe('All required fields present');
  });

  it('should fail when transactions array is empty', () => {
    const data: ReceiptData = {
      transactions: [], // Empty
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 0,
    };

    const result = evaluateDataCompleteness(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('transactions (empty list)');
  });

  it('should fail when transaction item_name is empty', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: '', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 10,
    };

    const result = evaluateDataCompleteness(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Transaction 1 item_name');
  });

  it('should fail when transaction item_name is whitespace only', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: '   ', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 10,
    };

    const result = evaluateDataCompleteness(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Transaction 1 item_name');
  });

  it('should report multiple missing fields', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: '', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
        { itemName: 'Item 2', quantity: 1, unitPrice: 20, unitDiscount: null, totalPrice: 20 },
      ],
      subtotal: null,
      serviceCharge: null,
      tax: null,
      rounding: null,
      discountOnTotal: null,
      grandTotal: 30,
    };

    const result = evaluateDataCompleteness(data);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Transaction 1 item_name');
  });

  it('should allow optional fields to be null', () => {
    const data: ReceiptData = {
      transactions: [
        { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
      ],
      subtotal: null, // Optional
      serviceCharge: null, // Optional
      tax: null, // Optional
      rounding: null, // Optional
      discountOnTotal: null, // Optional
      grandTotal: 10,
    };

    const result = evaluateDataCompleteness(data);
    expect(result.passed).toBe(true);
  });
});
