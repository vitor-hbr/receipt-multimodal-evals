import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  RunMetadata,
  RunSummary,
  ReceiptEvaluationResult,
  RunMetadataJson,
  RunSummaryJson,
  ReceiptEvaluationResultJson,
} from '@/lib/types';
import {
  runMetadataFromJson,
  runMetadataToJson,
  runSummaryFromJson,
  runSummaryToJson,
  receiptEvaluationResultFromJson,
  receiptEvaluationResultToJson,
} from './converters';

export interface SaveResultsOptions {
  runId?: string;
  runName?: string | null;
  dataDirectory: string;
}

export interface LoadedRun {
  metadata: RunMetadata;
  summary: RunSummary;
  results: ReceiptEvaluationResult[];
}

/**
 * FileStorage class for reading and writing evaluation results
 * Maintains backward compatibility with Python-generated JSON files (snake_case)
 */
export class FileStorage {
  private resultsDir: string;

  constructor(resultsDir: string) {
    this.resultsDir = resultsDir;
  }

  /**
   * Ensure the results directory exists
   */
  async ensureResultsDir(): Promise<void> {
    try {
      await fs.mkdir(this.resultsDir, { recursive: true });
    } catch {
      // Directory already exists
    }
  }

  /**
   * List all available evaluation runs
   */
  async listRuns(): Promise<RunMetadata[]> {
    const runs: RunMetadata[] = [];

    try {
      await this.ensureResultsDir();
      const entries = await fs.readdir(this.resultsDir, { withFileTypes: true });

      for (const entry of entries) {
        if (!entry.isDirectory()) continue;

        const runDir = path.join(this.resultsDir, entry.name);
        const metadataPath = path.join(runDir, 'metadata.json');

        try {
          const metadataContent = await fs.readFile(metadataPath, 'utf-8');
          const metadataJson: RunMetadataJson = JSON.parse(metadataContent);
          runs.push(runMetadataFromJson(metadataJson));
        } catch {
          // If metadata file doesn't exist or is invalid, create basic metadata
          try {
            const stat = await fs.stat(runDir);
            runs.push({
              runId: entry.name,
              runName: null,
              timestamp: stat.mtime.toISOString(),
              totalReceipts: 0,
              dataDirectory: '',
              resultsDirectory: runDir,
            });
          } catch {
            // Skip if we can't even stat the directory
          }
        }
      }

      // Sort by timestamp (newest first)
      runs.sort((a, b) => {
        const dateA = new Date(a.timestamp).getTime();
        const dateB = new Date(b.timestamp).getTime();
        return dateB - dateA;
      });
    } catch (error) {
      console.error('Error listing runs:', error);
    }

    return runs;
  }

  /**
   * Save evaluation results to disk
   */
  async saveResults(
    results: ReceiptEvaluationResult[],
    summary: RunSummary,
    options: SaveResultsOptions
  ): Promise<string> {
    const runId = options.runId || this.generateRunId();
    const runDir = path.join(this.resultsDir, runId);

    // Create run directory
    await fs.mkdir(runDir, { recursive: true });

    // Convert results to JSON format (snake_case for compatibility)
    const resultsJson: ReceiptEvaluationResultJson[] = results.map(
      receiptEvaluationResultToJson
    );

    // Save detailed results
    const resultsPath = path.join(runDir, 'detailed_results.json');
    await fs.writeFile(resultsPath, JSON.stringify(resultsJson, null, 2));

    // Save summary
    const summaryJson: RunSummaryJson = runSummaryToJson(summary);
    const summaryPath = path.join(runDir, 'summary.json');
    await fs.writeFile(summaryPath, JSON.stringify(summaryJson, null, 2));

    // Create and save metadata
    const metadata: RunMetadata = {
      runId,
      runName: options.runName ?? null,
      timestamp: new Date().toISOString(),
      totalReceipts: results.length,
      dataDirectory: options.dataDirectory,
      resultsDirectory: runDir,
    };

    const metadataJson: RunMetadataJson = runMetadataToJson(metadata);
    const metadataPath = path.join(runDir, 'metadata.json');
    await fs.writeFile(metadataPath, JSON.stringify(metadataJson, null, 2));

    console.log(`✅ Results saved to: ${runDir}`);
    return runId;
  }

  /**
   * Load evaluation results from disk
   */
  async loadResults(runId: string): Promise<LoadedRun> {
    const runDir = path.join(this.resultsDir, runId);

    // Check if run directory exists
    try {
      await fs.access(runDir);
    } catch {
      throw new Error(`Results directory not found: ${runDir}`);
    }

    // Load detailed results
    const resultsPath = path.join(runDir, 'detailed_results.json');
    let resultsJson: ReceiptEvaluationResultJson[];
    try {
      const resultsContent = await fs.readFile(resultsPath, 'utf-8');
      resultsJson = JSON.parse(resultsContent);
    } catch {
      throw new Error(`Detailed results file not found: ${resultsPath}`);
    }

    // Load summary
    const summaryPath = path.join(runDir, 'summary.json');
    let summaryJson: RunSummaryJson;
    try {
      const summaryContent = await fs.readFile(summaryPath, 'utf-8');
      summaryJson = JSON.parse(summaryContent);
    } catch {
      // Generate summary from results if file doesn't exist
      summaryJson = this.generateSummaryFromResults(resultsJson);
    }

    // Load metadata
    const metadataPath = path.join(runDir, 'metadata.json');
    let metadataJson: RunMetadataJson;
    try {
      const metadataContent = await fs.readFile(metadataPath, 'utf-8');
      metadataJson = JSON.parse(metadataContent);
    } catch {
      // Create basic metadata if file doesn't exist
      metadataJson = {
        run_id: runId,
        run_name: null,
        timestamp: summaryJson.timestamp || new Date().toISOString(),
        total_receipts: resultsJson.length,
        data_directory: '',
        results_directory: runDir,
      };
    }

    // Convert to camelCase types
    const results = resultsJson.map(receiptEvaluationResultFromJson);
    const summary = runSummaryFromJson(summaryJson);
    const metadata = runMetadataFromJson(metadataJson);

    return { metadata, summary, results };
  }

  /**
   * Delete an evaluation run
   */
  async deleteRun(runId: string): Promise<void> {
    const runDir = path.join(this.resultsDir, runId);

    try {
      await fs.rm(runDir, { recursive: true });
      console.log(`🗑️ Deleted run: ${runId}`);
    } catch (error) {
      throw new Error(`Failed to delete run ${runId}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Check if a run exists
   */
  async runExists(runId: string): Promise<boolean> {
    const runDir = path.join(this.resultsDir, runId);
    try {
      await fs.access(runDir);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate a unique run ID based on timestamp
   */
  private generateRunId(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    return `${year}${month}${day}_${hours}${minutes}${seconds}`;
  }

  /**
   * Generate summary statistics from results when summary file is missing
   */
  private generateSummaryFromResults(results: ReceiptEvaluationResultJson[]): RunSummaryJson {
    const totalReceipts = results.length;
    const successfulExtractions = results.filter((r) => r.extraction_successful).length;
    const overallPassed = results.filter((r) => r.overall_passed).length;

    // Initialize evaluation statistics
    const evaluationStats: Record<string, { passed: number; total: number; pass_rate: number }> = {
      sum_validation: { passed: 0, total: 0, pass_rate: 0 },
      positive_values: { passed: 0, total: 0, pass_rate: 0 },
      subtotal_consistency: { passed: 0, total: 0, pass_rate: 0 },
      unit_price_accuracy: { passed: 0, total: 0, pass_rate: 0 },
      grand_total_calculation: { passed: 0, total: 0, pass_rate: 0 },
      data_completeness: { passed: 0, total: 0, pass_rate: 0 },
    };

    for (const result of results) {
      if (result.extraction_successful) {
        for (const evaluation of result.evaluations) {
          const checkName = evaluation.check_name;
          if (evaluationStats[checkName]) {
            evaluationStats[checkName].total++;
            if (evaluation.passed) {
              evaluationStats[checkName].passed++;
            }
          }
        }
      }
    }

    // Calculate pass rates
    for (const key of Object.keys(evaluationStats)) {
      if (evaluationStats[key].total > 0) {
        evaluationStats[key].pass_rate = evaluationStats[key].passed / evaluationStats[key].total;
      }
    }

    return {
      total_receipts: totalReceipts,
      successful_extractions: successfulExtractions,
      extraction_success_rate: totalReceipts > 0 ? successfulExtractions / totalReceipts : 0,
      overall_passed: overallPassed,
      overall_pass_rate: totalReceipts > 0 ? overallPassed / totalReceipts : 0,
      evaluation_statistics: evaluationStats,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Get the results directory path
   */
  getResultsDir(): string {
    return this.resultsDir;
  }
}
