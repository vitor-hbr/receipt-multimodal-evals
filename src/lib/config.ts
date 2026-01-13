import path from 'node:path';

/**
 * Get the absolute path to the results directory
 */
export function getResultsDir(): string {
  // Use environment variable if set, otherwise default to project root/results
  if (process.env.RESULTS_DIR) {
    return process.env.RESULTS_DIR;
  }

  // Default to results directory in project root
  return path.join(process.cwd(), 'results');
}

/**
 * Get the absolute path to the data directory
 */
export function getDataDir(): string {
  // Use environment variable if set, otherwise default to project root/data
  if (process.env.DATA_DIR) {
    return process.env.DATA_DIR;
  }

  // Default to data directory in project root
  return path.join(process.cwd(), 'data');
}

/**
 * Get the default concurrency for evaluations
 */
export function getDefaultConcurrency(): number {
  const envConcurrency = process.env.EVALUATION_CONCURRENCY;
  if (envConcurrency) {
    const parsed = parseInt(envConcurrency, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 10;
}
