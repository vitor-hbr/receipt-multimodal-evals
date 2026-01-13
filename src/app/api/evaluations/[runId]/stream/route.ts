import { NextRequest } from 'next/server';
import { ReceiptEvaluator } from '@/lib/evaluator';
import { FileStorage } from '@/lib/storage';
import { getResultsDir, getDataDir, getDefaultConcurrency } from '@/lib/config';
import type { EvaluationStreamEvent } from '@/lib/types';

interface RouteParams {
  params: Promise<{ runId: string }>;
}

/**
 * GET /api/evaluations/[runId]/stream
 * Stream evaluation progress via Server-Sent Events
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<Response> {
  const { runId } = await params;

  // Get optional parameters from query string
  const searchParams = request.nextUrl.searchParams;
  const runName = searchParams.get('runName');
  const concurrencyParam = searchParams.get('concurrency');
  const concurrency = concurrencyParam
    ? parseInt(concurrencyParam, 10) || getDefaultConcurrency()
    : getDefaultConcurrency();

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: EvaluationStreamEvent) => {
        const data = `data: ${JSON.stringify(event)}\n\n`;
        controller.enqueue(encoder.encode(data));
      };

      try {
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

        // Run evaluation with progress callbacks
        const results = await evaluator.evaluateAllReceipts(
          (current, total, receiptId, status) => {
            sendEvent({
              type: 'progress',
              current,
              total,
              receiptId,
              status,
            });
          }
        );

        // Generate summary and save results
        const summary = evaluator.getSummaryStatistics(results);
        const savedRunId = await storage.saveResults(results, summary, {
          runId,
          runName,
          dataDirectory: evaluator.getTrainingDir(),
        });

        // Send completion event
        sendEvent({
          type: 'complete',
          runId: savedRunId,
          summary,
        });
      } catch (error) {
        // Send error event
        sendEvent({
          type: 'error',
          error: error instanceof Error ? error.message : String(error),
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
