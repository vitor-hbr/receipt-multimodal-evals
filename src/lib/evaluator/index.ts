import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  ReceiptData,
  EvaluationResult,
  ReceiptEvaluationResult,
  RunSummary,
  EvaluationCheckName,
} from '@/lib/types';
import { Semaphore } from './semaphore';
import {
  preprocessImage,
  imageBufferToBase64,
} from './image-processor';
import {
  evaluateSumValidation,
  evaluatePositiveValues,
  evaluateSubtotalConsistency,
  evaluateUnitPriceAccuracy,
  evaluateGrandTotalCalculation,
  evaluateDataCompleteness,
} from './checks';

export interface EvaluatorConfig {
  dataDir: string;
  resultsDir?: string;
  concurrency?: number;
}

export interface ReceiptFile {
  imagePath: string;
  metadataPath: string | null;
}

export type ProgressCallback = (
  current: number,
  total: number,
  receiptId: string,
  status: 'processing' | 'completed' | 'failed'
) => void;

/**
 * Run all evaluation checks on extracted data
 */
export function runAllEvaluations(data: ReceiptData): EvaluationResult[] {
  return [
    evaluateSumValidation(data),
    evaluatePositiveValues(data),
    evaluateSubtotalConsistency(data),
    evaluateUnitPriceAccuracy(data),
    evaluateGrandTotalCalculation(data),
    evaluateDataCompleteness(data),
  ];
}

/**
 * Check if all evaluations passed
 */
export function allEvaluationsPassed(evaluations: EvaluationResult[]): boolean {
  return evaluations.every((e) => e.passed);
}

/**
 * Calculate pass rate from evaluations
 */
export function calculatePassRate(evaluations: EvaluationResult[]): number {
  if (evaluations.length === 0) return 0;
  return evaluations.filter((e) => e.passed).length / evaluations.length;
}

/**
 * Main Receipt Evaluator class
 */
export class ReceiptEvaluator {
  private dataDir: string;
  private trainingDir: string;
  private resultsDir: string;
  private concurrency: number;

  constructor(config: EvaluatorConfig) {
    this.dataDir = config.dataDir;
    this.trainingDir = path.join(
      config.dataDir,
      'cord-v2',
      'images_and_metadata',
      'train_100'
    );
    this.resultsDir = config.resultsDir || path.join(path.dirname(config.dataDir), 'results');
    this.concurrency = config.concurrency || 10;
  }

  /**
   * Get all receipt files from the training directory
   */
  async getReceiptFiles(): Promise<ReceiptFile[]> {
    const receiptFiles: ReceiptFile[] = [];

    try {
      const files = await fs.readdir(this.trainingDir);
      const pngFiles = files.filter(
        (f) => f.startsWith('train_') && f.endsWith('.png')
      );

      for (const pngFile of pngFiles) {
        const receiptId = path.parse(pngFile).name;
        const imagePath = path.join(this.trainingDir, pngFile);
        const metadataPath = path.join(this.trainingDir, `${receiptId}_metadata.json`);

        let hasMetadata = false;
        try {
          await fs.access(metadataPath);
          hasMetadata = true;
        } catch {
          // Metadata file doesn't exist
        }

        receiptFiles.push({
          imagePath,
          metadataPath: hasMetadata ? metadataPath : null,
        });
      }

      // Sort by receipt ID
      receiptFiles.sort((a, b) => {
        const idA = path.parse(a.imagePath).name;
        const idB = path.parse(b.imagePath).name;
        return idA.localeCompare(idB);
      });
    } catch (error) {
      console.error('Error reading receipt files:', error);
    }

    return receiptFiles;
  }

  /**
   * Extract receipt data using BAML
   * This method requires the BAML client to be available
   */
  async extractReceiptData(
    imagePath: string
  ): Promise<{ success: boolean; data: ReceiptData | null; error: string | null }> {
    try {
      // Preprocess the image
      const imageBuffer = await preprocessImage(imagePath, 1.0);
      const base64Image = imageBufferToBase64(imageBuffer);

      // Import BAML client dynamically to avoid issues during build
      const bamlClient = await import('../../../baml_client/baml_client');
      const { Image } = await import('@boundaryml/baml');

      // Create BAML image from base64
      const image = Image.fromBase64('image/png', base64Image);

      // Call BAML extraction function
      const result = await bamlClient.b.ExtractReceiptTransactions(image);

      // Convert BAML result to our types
      type BamlTransaction = { item_name: string; quantity: number; unit_price: number; unit_discount?: number | null; total_price: number };
      const receiptData: ReceiptData = {
        transactions: result.transactions.map((t: BamlTransaction) => ({
          itemName: t.item_name,
          quantity: t.quantity,
          unitPrice: t.unit_price,
          unitDiscount: t.unit_discount ?? null,
          totalPrice: t.total_price,
        })),
        subtotal: result.subtotal ?? null,
        serviceCharge: result.service_charge ?? null,
        tax: result.tax ?? null,
        rounding: result.rounding ?? null,
        discountOnTotal: result.discount_on_total ?? null,
        grandTotal: result.grand_total,
      };

      return { success: true, data: receiptData, error: null };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Evaluate a single receipt with optional retry
   */
  async evaluateReceipt(receiptFile: ReceiptFile): Promise<ReceiptEvaluationResult> {
    const receiptId = path.parse(receiptFile.imagePath).name;

    // First attempt: Extract data using BAML
    const { success, data, error } = await this.extractReceiptData(receiptFile.imagePath);

    const result: ReceiptEvaluationResult = {
      receiptId,
      imagePath: receiptFile.imagePath,
      extractionSuccessful: success,
      extractionError: error,
      extractedData: data,
      evaluations: [],
      retryAttempted: false,
      overallPassed: false,
      passRate: 0,
    };

    // If extraction failed, return early
    if (!success || !data) {
      return result;
    }

    // Run all evaluations on first attempt
    const firstEvaluations = runAllEvaluations(data);
    result.evaluations = firstEvaluations;
    result.overallPassed = allEvaluationsPassed(firstEvaluations);
    result.passRate = calculatePassRate(firstEvaluations);

    // Check if any evaluations failed - if so, retry extraction
    if (!result.overallPassed) {
      console.log(`  ⚠️  First attempt failed evaluations for ${receiptId}, retrying extraction...`);

      // Store first attempt data
      result.firstAttemptData = data;
      result.firstAttemptEvaluations = firstEvaluations;
      result.retryAttempted = true;

      // Second attempt: Extract data again
      const retryResult = await this.extractReceiptData(receiptFile.imagePath);

      // Update result with second attempt
      result.extractionSuccessful = retryResult.success;
      result.extractionError = retryResult.error;
      result.extractedData = retryResult.data;

      if (retryResult.success && retryResult.data) {
        // Run evaluations on second attempt
        const retryEvaluations = runAllEvaluations(retryResult.data);
        result.evaluations = retryEvaluations;
        result.overallPassed = allEvaluationsPassed(retryEvaluations);
        result.passRate = calculatePassRate(retryEvaluations);

        if (result.overallPassed) {
          console.log(`  ✅ Retry successful for ${receiptId}`);
        } else {
          console.log(`  ❌ Retry also failed for ${receiptId}`);
        }
      } else {
        // Second extraction failed
        result.evaluations = [];
        result.overallPassed = false;
        result.passRate = 0;
        console.log(`  ❌ Retry extraction failed for ${receiptId}`);
      }
    }

    return result;
  }

  /**
   * Evaluate all receipts with concurrency control
   */
  async evaluateAllReceipts(
    onProgress?: ProgressCallback
  ): Promise<ReceiptEvaluationResult[]> {
    const receiptFiles = await this.getReceiptFiles();
    const semaphore = new Semaphore(this.concurrency);
    const results: ReceiptEvaluationResult[] = [];
    let completedCount = 0;
    const totalCount = receiptFiles.length;

    console.log(`Found ${totalCount} receipts to evaluate (max ${this.concurrency} concurrent)...`);

    const processReceipt = async (
      receiptFile: ReceiptFile,
      _index: number
    ): Promise<ReceiptEvaluationResult> => {
      return semaphore.withLock(async () => {
        const receiptId = path.parse(receiptFile.imagePath).name;
        onProgress?.(completedCount, totalCount, receiptId, 'processing');

        try {
          const result = await this.evaluateReceipt(receiptFile);
          completedCount++;
          console.log(`[${completedCount}/${totalCount}] Processed: ${receiptId}`);
          onProgress?.(completedCount, totalCount, receiptId, 'completed');
          return result;
        } catch (error) {
          completedCount++;
          console.log(`[${completedCount}/${totalCount}] Failed: ${receiptId} - ${error}`);
          onProgress?.(completedCount, totalCount, receiptId, 'failed');
          return {
            receiptId: path.parse(receiptFile.imagePath).name,
            imagePath: receiptFile.imagePath,
            extractionSuccessful: false,
            extractionError: `Unexpected error: ${error instanceof Error ? error.message : String(error)}`,
            extractedData: null,
            evaluations: [],
            retryAttempted: false,
            overallPassed: false,
            passRate: 0,
          };
        }
      });
    };

    // Process all receipts concurrently
    const promises = receiptFiles.map((file, index) => processReceipt(file, index));
    const allResults = await Promise.all(promises);
    results.push(...allResults);

    return results;
  }

  /**
   * Generate summary statistics from evaluation results
   */
  getSummaryStatistics(results: ReceiptEvaluationResult[]): RunSummary {
    const totalReceipts = results.length;
    const successfulExtractions = results.filter((r) => r.extractionSuccessful).length;
    const overallPassed = results.filter((r) => r.overallPassed).length;

    // Evaluation statistics by type
    const evalStats: Record<EvaluationCheckName, { passed: number; total: number; passRate: number }> = {
      sum_validation: { passed: 0, total: 0, passRate: 0 },
      positive_values: { passed: 0, total: 0, passRate: 0 },
      subtotal_consistency: { passed: 0, total: 0, passRate: 0 },
      unit_price_accuracy: { passed: 0, total: 0, passRate: 0 },
      grand_total_calculation: { passed: 0, total: 0, passRate: 0 },
      data_completeness: { passed: 0, total: 0, passRate: 0 },
    };

    for (const result of results) {
      if (result.extractionSuccessful) {
        for (const evaluation of result.evaluations) {
          const checkName = evaluation.checkName as EvaluationCheckName;
          if (evalStats[checkName]) {
            evalStats[checkName].total++;
            if (evaluation.passed) {
              evalStats[checkName].passed++;
            }
          }
        }
      }
    }

    // Calculate pass rates
    for (const key of Object.keys(evalStats) as EvaluationCheckName[]) {
      if (evalStats[key].total > 0) {
        evalStats[key].passRate = evalStats[key].passed / evalStats[key].total;
      }
    }

    return {
      totalReceipts,
      successfulExtractions,
      extractionSuccessRate: totalReceipts > 0 ? successfulExtractions / totalReceipts : 0,
      overallPassed,
      overallPassRate: totalReceipts > 0 ? overallPassed / totalReceipts : 0,
      evaluationStatistics: evalStats,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Get the results directory path
   */
  getResultsDir(): string {
    return this.resultsDir;
  }

  /**
   * Get the training directory path
   */
  getTrainingDir(): string {
    return this.trainingDir;
  }
}

// Re-export types and utilities
export { Semaphore } from './semaphore';
export * from './checks';
export * from './image-processor';
