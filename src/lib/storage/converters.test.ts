import { describe, it, expect } from 'vitest';
import {
  transactionFromJson,
  transactionToJson,
  receiptDataFromJson,
  receiptDataToJson,
  evaluationResultFromJson,
  evaluationResultToJson,
} from './converters';
import type { Transaction, ReceiptData, EvaluationResult, TransactionJson, ReceiptDataJson, EvaluationResultJson } from '@/lib/types';

describe('Transaction converters', () => {
  const transactionJson: TransactionJson = {
    item_name: 'Test Item',
    quantity: 2,
    unit_price: 10.5,
    unit_discount: 1.0,
    total_price: 19.0,
  };

  const transaction: Transaction = {
    itemName: 'Test Item',
    quantity: 2,
    unitPrice: 10.5,
    unitDiscount: 1.0,
    totalPrice: 19.0,
  };

  it('should convert transaction from JSON (snake_case to camelCase)', () => {
    const result = transactionFromJson(transactionJson);
    expect(result).toEqual(transaction);
  });

  it('should convert transaction to JSON (camelCase to snake_case)', () => {
    const result = transactionToJson(transaction);
    expect(result).toEqual(transactionJson);
  });

  it('should handle null unit_discount', () => {
    const jsonWithNull: TransactionJson = { ...transactionJson, unit_discount: null };
    const result = transactionFromJson(jsonWithNull);
    expect(result.unitDiscount).toBeNull();
  });
});

describe('ReceiptData converters', () => {
  const receiptDataJson: ReceiptDataJson = {
    transactions: [
      { item_name: 'Item 1', quantity: 1, unit_price: 10, unit_discount: null, total_price: 10 },
    ],
    subtotal: 10,
    service_charge: 1,
    tax: 1,
    rounding: -0.5,
    discount_on_total: null,
    grand_total: 11.5,
  };

  const receiptData: ReceiptData = {
    transactions: [
      { itemName: 'Item 1', quantity: 1, unitPrice: 10, unitDiscount: null, totalPrice: 10 },
    ],
    subtotal: 10,
    serviceCharge: 1,
    tax: 1,
    rounding: -0.5,
    discountOnTotal: null,
    grandTotal: 11.5,
  };

  it('should convert receipt data from JSON', () => {
    const result = receiptDataFromJson(receiptDataJson);
    expect(result).toEqual(receiptData);
  });

  it('should convert receipt data to JSON', () => {
    const result = receiptDataToJson(receiptData);
    expect(result).toEqual(receiptDataJson);
  });
});

describe('EvaluationResult converters', () => {
  const evaluationJson: EvaluationResultJson = {
    check_name: 'sum_validation',
    passed: true,
    message: 'Test passed',
    expected_value: 100,
    actual_value: 100,
  };

  const evaluation: EvaluationResult = {
    checkName: 'sum_validation',
    passed: true,
    message: 'Test passed',
    expectedValue: 100,
    actualValue: 100,
  };

  it('should convert evaluation result from JSON', () => {
    const result = evaluationResultFromJson(evaluationJson);
    expect(result).toEqual(evaluation);
  });

  it('should convert evaluation result to JSON', () => {
    const result = evaluationResultToJson(evaluation);
    expect(result).toEqual(evaluationJson);
  });

  it('should handle null values', () => {
    const jsonWithNulls: EvaluationResultJson = {
      ...evaluationJson,
      expected_value: null,
      actual_value: null,
    };
    const result = evaluationResultFromJson(jsonWithNulls);
    expect(result.expectedValue).toBeNull();
    expect(result.actualValue).toBeNull();
  });
});
