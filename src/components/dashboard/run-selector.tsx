'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useEvaluationRuns, formatRunForDisplay } from '@/hooks/use-evaluations';
import { Loader2, RefreshCw } from 'lucide-react';

interface RunSelectorProps {
  selectedRunId: string | null;
  onRunSelect: (runId: string) => void;
}

export function RunSelector({ selectedRunId, onRunSelect }: RunSelectorProps) {
  const { runs, isLoading, isError, mutate } = useEvaluationRuns();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading runs...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-destructive">Error loading runs</span>
        <Button variant="ghost" size="sm" onClick={() => mutate()}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  if (runs.length === 0) {
    return (
      <div className="text-muted-foreground">
        No evaluation runs found. Run evaluations using the CLI or API.
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex-1 max-w-md">
        <Select value={selectedRunId || ''} onValueChange={onRunSelect}>
          <SelectTrigger>
            <SelectValue placeholder="Select an evaluation run" />
          </SelectTrigger>
          <SelectContent>
            {runs.map((run) => (
              <SelectItem key={run.runId} value={run.runId}>
                {formatRunForDisplay(run)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button variant="ghost" size="icon" onClick={() => mutate()}>
        <RefreshCw className="h-4 w-4" />
      </Button>
    </div>
  );
}
