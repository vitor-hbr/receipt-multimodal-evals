'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RunSummary, EvaluationCheckName } from '@/lib/types';
import { snakeCaseToTitleCase } from '@/lib/utils';

interface EvaluationBreakdownChartProps {
  summary: RunSummary;
}

const CHECK_ORDER: EvaluationCheckName[] = [
  'sum_validation',
  'positive_values',
  'subtotal_consistency',
  'unit_price_accuracy',
  'grand_total_calculation',
  'data_completeness',
];

export function EvaluationBreakdownChart({ summary }: EvaluationBreakdownChartProps) {
  const data = CHECK_ORDER.map((checkName) => {
    const stats = summary.evaluationStatistics[checkName];
    return {
      name: snakeCaseToTitleCase(checkName),
      checkName,
      passed: stats?.passed || 0,
      failed: (stats?.total || 0) - (stats?.passed || 0),
      passRate: stats?.passRate || 0,
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Evaluation Results by Check Type</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis type="number" />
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
                formatter={(value: number, name: string) => [
                  value,
                  name.charAt(0).toUpperCase() + name.slice(1),
                ]}
              />
              <Legend />
              <Bar
                dataKey="passed"
                stackId="a"
                fill="hsl(var(--success))"
                name="Passed"
              />
              <Bar
                dataKey="failed"
                stackId="a"
                fill="hsl(var(--destructive))"
                name="Failed"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
