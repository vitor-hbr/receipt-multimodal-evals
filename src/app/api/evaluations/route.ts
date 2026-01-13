import { NextRequest, NextResponse } from 'next/server';
import { FileStorage } from '@/lib/storage';
import { ReceiptEvaluator } from '@/lib/evaluator';
import { getResultsDir, getDataDir, getDefaultConcurrency } from '@/lib/config';
import type { ListRunsResponse, StartEvaluationResponse, ApiError } from '@/lib/types';

/**
 * GET /api/evaluations
 * List all evaluation runs
 */
export async function GET(): Promise<NextResponse<ListRunsResponse | ApiError>> {
  try {
    const storage = new FileStorage(getResultsDir());
    const runs = await storage.listRuns();

    return NextResponse.json({ runs });
  } catch (error) {
    console.error('Error listing evaluations:', error);
    return NextResponse.json(
      { error: 'Failed to list evaluations', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

/**
 * POST /api/evaluations
 * Start a new evaluation run
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<StartEvaluationResponse | ApiError>> {
  try {
    // Parse request body
    let runName: string | null = null;
    let concurrency = getDefaultConcurrency();

    try {
      const body = await request.json();
      runName = body.runName || null;
      if (body.concurrency && typeof body.concurrency === 'number' && body.concurrency > 0) {
        concurrency = body.concurrency;
      }
    } catch {
      // Body is optional, use defaults
    }

    const dataDir = getDataDir();
    const resultsDir = getResultsDir();

    // Initialize evaluator and storage
    const evaluator = new ReceiptEvaluator({
      dataDir,
      resultsDir,
      concurrency,
    });

    const storage = new FileStorage(resultsDir);
    await storage.ensureResultsDir();

    // Run evaluation
    console.log(`🚀 Starting evaluation with concurrency ${concurrency}...`);
    const results = await evaluator.evaluateAllReceipts();

    // Generate summary and save results
    const summary = evaluator.getSummaryStatistics(results);
    const runId = await storage.saveResults(results, summary, {
      runName,
      dataDirectory: evaluator.getTrainingDir(),
    });

    return NextResponse.json({ runId, status: 'started' });
  } catch (error) {
    console.error('Error starting evaluation:', error);
    return NextResponse.json(
      { error: 'Failed to start evaluation', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
