import { NextRequest, NextResponse } from 'next/server';
import { FileStorage } from '@/lib/storage';
import { getResultsDir } from '@/lib/config';
import type { GetRunResponse, DeleteRunResponse, ApiError } from '@/lib/types';

interface RouteParams {
  params: Promise<{ runId: string }>;
}

/**
 * GET /api/evaluations/[runId]
 * Get results for a specific evaluation run
 */
export async function GET(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<GetRunResponse | ApiError>> {
  try {
    const { runId } = await params;
    const storage = new FileStorage(getResultsDir());

    // Check if run exists
    const exists = await storage.runExists(runId);
    if (!exists) {
      return NextResponse.json(
        { error: 'Run not found', details: `Evaluation run ${runId} does not exist` },
        { status: 404 }
      );
    }

    // Load and return results
    const { metadata, summary, results } = await storage.loadResults(runId);

    return NextResponse.json({ metadata, summary, results });
  } catch (error) {
    console.error('Error loading run:', error);
    return NextResponse.json(
      { error: 'Failed to load run', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/evaluations/[runId]
 * Delete an evaluation run
 */
export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<DeleteRunResponse | ApiError>> {
  try {
    const { runId } = await params;
    const storage = new FileStorage(getResultsDir());

    // Check if run exists
    const exists = await storage.runExists(runId);
    if (!exists) {
      return NextResponse.json(
        { error: 'Run not found', details: `Evaluation run ${runId} does not exist` },
        { status: 404 }
      );
    }

    // Delete the run
    await storage.deleteRun(runId);

    return NextResponse.json({ success: true, runId });
  } catch (error) {
    console.error('Error deleting run:', error);
    return NextResponse.json(
      { error: 'Failed to delete run', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
