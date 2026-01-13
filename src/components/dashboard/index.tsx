'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RunSelector } from './run-selector';
import { SummaryStats } from './summary-stats';
import { EvaluationBreakdownChart } from './evaluation-breakdown-chart';
import { DetailedResults } from './detailed-results';
import { ComparisonView } from './comparison-view';
import { useEvaluationRun, useEvaluationRuns } from '@/hooks/use-evaluations';
import { Loader2 } from 'lucide-react';

export function Dashboard() {
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('analysis');
  const { runs } = useEvaluationRuns();
  const { data, isLoading, isError } = useEvaluationRun(selectedRunId);

  // Auto-select the first run if none selected
  useEffect(() => {
    if (!selectedRunId && runs.length > 0) {
      setSelectedRunId(runs[0].runId);
    }
  }, [runs, selectedRunId]);

  const handleRunSelect = (runId: string) => {
    setSelectedRunId(runId);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-tight">
          Receipt Evaluation Dashboard
        </h1>
        <p className="text-muted-foreground">
          Browse and analyze receipt evaluation results
        </p>
      </div>

      {/* Run Selector */}
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Select Evaluation Run</h2>
        <RunSelector
          selectedRunId={selectedRunId}
          onRunSelect={handleRunSelect}
        />
      </div>

      {/* Loading State */}
      {isLoading && selectedRunId && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading results...</span>
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="text-center py-12 text-destructive">
          Error loading evaluation results. Please try again.
        </div>
      )}

      {/* Results */}
      {data && !isLoading && (
        <>
          {/* Summary Stats */}
          <SummaryStats summary={data.summary} runId={selectedRunId!} />

          <hr className="border-border" />

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList>
              <TabsTrigger value="analysis">Analysis</TabsTrigger>
              <TabsTrigger value="detailed">Detailed Results</TabsTrigger>
              <TabsTrigger value="compare">Compare Runs</TabsTrigger>
            </TabsList>

            <TabsContent value="analysis" className="space-y-4">
              <EvaluationBreakdownChart summary={data.summary} />
            </TabsContent>

            <TabsContent value="detailed" className="space-y-4">
              <DetailedResults results={data.results} />
            </TabsContent>

            <TabsContent value="compare" className="space-y-4">
              <ComparisonView currentRunId={selectedRunId} />
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Empty State */}
      {!selectedRunId && !isLoading && runs.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No evaluation runs found.</p>
          <p className="text-sm mt-2">
            Run evaluations using the CLI or start a new evaluation via the API.
          </p>
          <pre className="mt-4 bg-muted p-4 rounded text-left text-sm max-w-md mx-auto">
            {`# Run evaluation via CLI
bun run baml:generate
curl -X POST /api/evaluations`}
          </pre>
        </div>
      )}
    </div>
  );
}
