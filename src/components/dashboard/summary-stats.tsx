'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RunSummary } from '@/lib/types';
import { formatPercent } from '@/lib/utils';
import { FileCheck, CheckCircle2, XCircle, BarChart3 } from 'lucide-react';

interface SummaryStatsProps {
  summary: RunSummary;
  runId: string;
}

export function SummaryStats({ summary, runId }: SummaryStatsProps) {
  const extractionFailures = summary.totalReceipts - summary.successfulExtractions;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Receipts</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalReceipts}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Successful Extractions</CardTitle>
            <FileCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.successfulExtractions}</div>
            <p className="text-xs text-muted-foreground">
              {formatPercent(summary.extractionSuccessRate)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Passed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{summary.overallPassed}</div>
            <p className="text-xs text-muted-foreground">
              {formatPercent(summary.overallPassRate)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Extraction Failures</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{extractionFailures}</div>
          </CardContent>
        </Card>
      </div>

      <div className="text-sm text-muted-foreground">
        Run ID: <code className="bg-muted px-1 rounded">{runId}</code> | Timestamp:{' '}
        {new Date(summary.timestamp).toLocaleString()}
      </div>
    </div>
  );
}
