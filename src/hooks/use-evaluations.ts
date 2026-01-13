'use client';

import useSWR from 'swr';
import type {
  RunMetadata,
  GetRunResponse,
  ListRunsResponse,
} from '@/lib/types';

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'An error occurred');
  }
  return res.json();
};

/**
 * Hook to fetch all evaluation runs
 */
export function useEvaluationRuns() {
  const { data, error, isLoading, mutate } = useSWR<ListRunsResponse>(
    '/api/evaluations',
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );

  return {
    runs: data?.runs || [],
    isLoading,
    isError: error,
    mutate,
  };
}

/**
 * Hook to fetch a specific evaluation run
 */
export function useEvaluationRun(runId: string | null) {
  const { data, error, isLoading, mutate } = useSWR<GetRunResponse>(
    runId ? `/api/evaluations/${runId}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );

  return {
    data,
    isLoading,
    isError: error,
    mutate,
  };
}

/**
 * Hook to delete an evaluation run
 */
export function useDeleteRun() {
  const deleteRun = async (runId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/evaluations/${runId}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  return { deleteRun };
}

/**
 * Hook to start a new evaluation
 */
export function useStartEvaluation() {
  const startEvaluation = async (
    runName?: string,
    concurrency?: number
  ): Promise<{ runId: string } | null> => {
    try {
      const res = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runName, concurrency }),
      });
      if (res.ok) {
        return res.json();
      }
      return null;
    } catch {
      return null;
    }
  };

  return { startEvaluation };
}

/**
 * Format run for display in selector
 */
export function formatRunForDisplay(run: RunMetadata): string {
  const timestamp = new Date(run.timestamp);
  const formattedTime = timestamp.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (run.runName) {
    return `${run.runName} (${formattedTime}) - ${run.totalReceipts} receipts`;
  }
  return `${run.runId} (${formattedTime}) - ${run.totalReceipts} receipts`;
}
