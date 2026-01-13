'use client';

import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ReceiptDetailCard } from './receipt-detail-card';
import type { ReceiptEvaluationResult } from '@/lib/types';

interface DetailedResultsProps {
  results: ReceiptEvaluationResult[];
}

type StatusFilter = 'all' | 'passed' | 'failed' | 'extraction_failed';
type SortOption = 'receipt_id' | 'pass_rate' | 'status';

export function DetailedResults({ results }: DetailedResultsProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('receipt_id');

  const filteredAndSortedResults = useMemo(() => {
    let filtered = [...results];

    // Apply filter
    switch (statusFilter) {
      case 'passed':
        filtered = filtered.filter((r) => r.overallPassed);
        break;
      case 'failed':
        filtered = filtered.filter((r) => r.extractionSuccessful && !r.overallPassed);
        break;
      case 'extraction_failed':
        filtered = filtered.filter((r) => !r.extractionSuccessful);
        break;
    }

    // Apply sort
    switch (sortBy) {
      case 'receipt_id':
        filtered.sort((a, b) => a.receiptId.localeCompare(b.receiptId));
        break;
      case 'pass_rate':
        filtered.sort((a, b) => b.passRate - a.passRate);
        break;
      case 'status':
        filtered.sort((a, b) => {
          const statusA = a.extractionSuccessful ? (a.overallPassed ? 2 : 1) : 0;
          const statusB = b.extractionSuccessful ? (b.overallPassed ? 2 : 1) : 0;
          return statusB - statusA;
        });
        break;
    }

    return filtered;
  }, [results, statusFilter, sortBy]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Filter by Status:</span>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="passed">Passed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="extraction_failed">Extraction Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Sort by:</span>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="receipt_id">Receipt ID</SelectItem>
              <SelectItem value="pass_rate">Pass Rate</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Showing {filteredAndSortedResults.length} of {results.length} receipts
      </p>

      {/* Results list */}
      <div className="space-y-2">
        {filteredAndSortedResults.map((result) => (
          <ReceiptDetailCard key={result.receiptId} result={result} />
        ))}
      </div>

      {filteredAndSortedResults.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No receipts match the current filter.
        </div>
      )}
    </div>
  );
}
