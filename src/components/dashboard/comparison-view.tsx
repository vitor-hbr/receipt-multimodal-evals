'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useEvaluationRuns } from '@/hooks/use-evaluations';
import type { RunMetadata, RunSummary, EvaluationCheckName } from '@/lib/types';
import { snakeCaseToTitleCase, formatPercent, getPassRateColor } from '@/lib/utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Loader2, X } from 'lucide-react';

const AVAILABLE_METRICS: EvaluationCheckName[] = [
  'sum_validation',
  'positive_values',
  'subtotal_consistency',
  'unit_price_accuracy',
  'grand_total_calculation',
  'data_completeness',
];

interface ComparisonViewProps {
  currentRunId: string | null;
}

interface LoadedRunData {
  metadata: RunMetadata;
  summary: RunSummary;
}

export function ComparisonView({ currentRunId }: ComparisonViewProps) {
  const { runs } = useEvaluationRuns();
  const [selectedRunIds, setSelectedRunIds] = useState<string[]>(
    currentRunId ? [currentRunId] : []
  );
  const [selectedMetrics, setSelectedMetrics] = useState<EvaluationCheckName[]>(AVAILABLE_METRICS);
  const [loadedRuns, setLoadedRuns] = useState<Map<string, LoadedRunData>>(new Map());
  const [loadingRuns, setLoadingRuns] = useState<Set<string>>(new Set());

  // Load run data when selected
  const loadRunData = async (runId: string) => {
    if (loadedRuns.has(runId) || loadingRuns.has(runId)) return;

    setLoadingRuns((prev) => new Set(prev).add(runId));

    try {
      const res = await fetch(`/api/evaluations/${runId}`);
      if (res.ok) {
        const data = await res.json();
        setLoadedRuns((prev) => new Map(prev).set(runId, {
          metadata: data.metadata,
          summary: data.summary,
        }));
      }
    } catch (error) {
      console.error(`Error loading run ${runId}:`, error);
    } finally {
      setLoadingRuns((prev) => {
        const next = new Set(prev);
        next.delete(runId);
        return next;
      });
    }
  };

  const toggleRunSelection = (runId: string) => {
    if (selectedRunIds.includes(runId)) {
      setSelectedRunIds(selectedRunIds.filter((id) => id !== runId));
    } else {
      setSelectedRunIds([...selectedRunIds, runId]);
      loadRunData(runId);
    }
  };

  const toggleMetricSelection = (metric: EvaluationCheckName) => {
    if (selectedMetrics.includes(metric)) {
      if (selectedMetrics.length > 1) {
        setSelectedMetrics(selectedMetrics.filter((m) => m !== metric));
      }
    } else {
      setSelectedMetrics([...selectedMetrics, metric]);
    }
  };

  // Generate comparison data
  const comparisonData = useMemo(() => {
    const data: Array<{
      name: string;
      [key: string]: string | number;
    }> = [];

    for (const metric of selectedMetrics) {
      const row: { name: string; [key: string]: string | number } = {
        name: snakeCaseToTitleCase(metric),
      };

      for (const runId of selectedRunIds) {
        const runData = loadedRuns.get(runId);
        if (runData) {
          const stats = runData.summary.evaluationStatistics[metric];
          const label = runData.metadata.runName || runId.slice(0, 8);
          row[label] = stats ? Math.round(stats.passRate * 100) : 0;
        }
      }

      data.push(row);
    }

    return data;
  }, [selectedRunIds, selectedMetrics, loadedRuns]);

  // Get unique run labels for chart
  const runLabels = useMemo(() => {
    return selectedRunIds
      .map((runId) => {
        const runData = loadedRuns.get(runId);
        return runData?.metadata.runName || runId.slice(0, 8);
      })
      .filter(Boolean);
  }, [selectedRunIds, loadedRuns]);

  // Chart colors
  const COLORS = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
  ];

  if (runs.length < 2) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        At least 2 evaluation runs are required for comparison. Please run more evaluations first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Run Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Runs to Compare</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {runs.map((run) => {
              const isSelected = selectedRunIds.includes(run.runId);
              const isLoading = loadingRuns.has(run.runId);

              return (
                <Button
                  key={run.runId}
                  variant={isSelected ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleRunSelection(run.runId)}
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                  {run.runName || run.runId.slice(0, 8)}
                  {isSelected && <X className="h-3 w-3 ml-1" />}
                </Button>
              );
            })}
          </div>
          {selectedRunIds.length < 2 && (
            <p className="text-sm text-muted-foreground mt-2">
              Select at least 2 runs to enable comparison
            </p>
          )}
        </CardContent>
      </Card>

      {/* Metric Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Metrics to Compare</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_METRICS.map((metric) => {
              const isSelected = selectedMetrics.includes(metric);
              return (
                <Badge
                  key={metric}
                  variant={isSelected ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => toggleMetricSelection(metric)}
                >
                  {snakeCaseToTitleCase(metric)}
                </Badge>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Comparison Charts */}
      {selectedRunIds.length >= 2 && comparisonData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pass Rate Comparison (%)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={150}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px',
                    }}
                    formatter={(value: number) => [`${value}%`]}
                  />
                  {runLabels.map((label, index) => (
                    <Bar
                      key={label}
                      dataKey={label}
                      fill={COLORS[index % COLORS.length]}
                      name={label}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Table */}
      {selectedRunIds.length >= 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Summary Table</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4 font-medium">Metric</th>
                    {selectedRunIds.map((runId) => {
                      const runData = loadedRuns.get(runId);
                      return (
                        <th key={runId} className="text-left py-2 px-4 font-medium">
                          {runData?.metadata.runName || runId.slice(0, 8)}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {selectedMetrics.map((metric) => (
                    <tr key={metric} className="border-b">
                      <td className="py-2 px-4">{snakeCaseToTitleCase(metric)}</td>
                      {selectedRunIds.map((runId) => {
                        const runData = loadedRuns.get(runId);
                        const stats = runData?.summary.evaluationStatistics[metric];
                        const passRate = stats?.passRate || 0;
                        return (
                          <td
                            key={runId}
                            className={`py-2 px-4 font-medium ${getPassRateColor(passRate)}`}
                          >
                            {formatPercent(passRate)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
