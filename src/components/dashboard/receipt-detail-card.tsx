'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ReceiptEvaluationResult } from '@/lib/types';
import { formatPercent, snakeCaseToTitleCase, getPassRateColor } from '@/lib/utils';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Image as ImageIcon,
  FileJson,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from 'recharts';

interface ReceiptDetailCardProps {
  result: ReceiptEvaluationResult;
}

export function ReceiptDetailCard({ result }: ReceiptDetailCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const [showData, setShowData] = useState(false);

  const passedCount = result.evaluations.filter((e) => e.passed).length;
  const failedCount = result.evaluations.length - passedCount;

  const pieData = [
    { name: 'Passed', value: passedCount },
    { name: 'Failed', value: failedCount },
  ];

  const COLORS = ['hsl(var(--success))', 'hsl(var(--destructive))'];

  const getStatusBadge = () => {
    if (!result.extractionSuccessful) {
      return <Badge variant="destructive">Extraction Failed</Badge>;
    }
    if (result.overallPassed) {
      return <Badge variant="success">All Checks Passed</Badge>;
    }
    return (
      <Badge variant="warning">
        {formatPercent(result.passRate)} Passed
      </Badge>
    );
  };

  const getStatusIcon = () => {
    if (!result.extractionSuccessful) {
      return <XCircle className="h-5 w-5 text-destructive" />;
    }
    if (result.overallPassed) {
      return <CheckCircle2 className="h-5 w-5 text-success" />;
    }
    return <AlertCircle className="h-5 w-5 text-warning" />;
  };

  return (
    <Card className="mb-2">
      <CardHeader
        className="py-3 cursor-pointer hover:bg-muted/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
            {getStatusIcon()}
            <CardTitle className="text-base font-medium">
              {result.receiptId}
            </CardTitle>
            {getStatusBadge()}
            {result.retryAttempted && (
              <Badge variant="outline" className="text-xs">
                Retry Attempted
              </Badge>
            )}
          </div>
          {result.extractionSuccessful && (
            <span className={`text-sm font-medium ${getPassRateColor(result.passRate)}`}>
              {formatPercent(result.passRate)}
            </span>
          )}
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left column - Info */}
            <div className="lg:col-span-2 space-y-4">
              {/* Extraction status */}
              {!result.extractionSuccessful ? (
                <div className="p-3 bg-destructive/10 rounded-md text-destructive">
                  <strong>Extraction Error:</strong> {result.extractionError}
                </div>
              ) : (
                <div className="space-y-1 text-sm">
                  <p>
                    <strong>Transactions:</strong>{' '}
                    {result.extractedData?.transactions.length || 0}
                  </p>
                  <p>
                    <strong>Grand Total:</strong>{' '}
                    {result.extractedData?.grandTotal.toLocaleString()}
                  </p>
                </div>
              )}

              {/* Evaluation details */}
              {result.extractionSuccessful && result.evaluations.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Evaluation Details:</h4>
                  <div className="space-y-1">
                    {result.evaluations.map((evaluation, index) => (
                      <div
                        key={index}
                        className={`p-2 rounded text-sm ${
                          evaluation.passed
                            ? 'bg-success/10 text-success'
                            : 'bg-destructive/10 text-destructive'
                        }`}
                      >
                        <span className="font-medium">
                          {evaluation.passed ? '✓' : '✗'}{' '}
                          {snakeCaseToTitleCase(evaluation.checkName)}:
                        </span>{' '}
                        <span className="text-foreground/80">{evaluation.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Toggle buttons */}
              <div className="flex gap-2 pt-2 border-t">
                <Button
                  variant={showImage ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => setShowImage(!showImage)}
                >
                  <ImageIcon className="h-4 w-4 mr-1" />
                  {showImage ? 'Hide Image' : 'Show Image'}
                </Button>
                {result.extractionSuccessful && result.extractedData && (
                  <Button
                    variant={showData ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setShowData(!showData)}
                  >
                    <FileJson className="h-4 w-4 mr-1" />
                    {showData ? 'Hide Data' : 'Show Data'}
                  </Button>
                )}
              </div>

              {/* Image display */}
              {showImage && (
                <div className="border rounded-md p-2">
                  <h4 className="font-medium text-sm mb-2">Receipt Image</h4>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/images?path=${encodeURIComponent(result.imagePath)}`}
                    alt={`Receipt ${result.receiptId}`}
                    className="max-w-full h-auto rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}

              {/* Data display */}
              {showData && result.extractedData && (
                <div className="border rounded-md p-2">
                  <h4 className="font-medium text-sm mb-2">Extracted Data</h4>
                  <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-96">
                    {JSON.stringify(result.extractedData, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            {/* Right column - Chart */}
            {result.extractionSuccessful && result.evaluations.length > 0 && (
              <div className="flex flex-col items-center">
                <div className="h-32 w-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={50}
                        dataKey="value"
                      >
                        {pieData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-sm text-center font-medium">
                  Pass Rate: {formatPercent(result.passRate)}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
