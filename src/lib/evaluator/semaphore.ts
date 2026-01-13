/**
 * Promise-based Semaphore for concurrency control
 * Replacement for Python's asyncio.Semaphore
 */
export class Semaphore {
  private permits: number;
  private waiting: Array<() => void> = [];

  constructor(permits: number) {
    this.permits = permits;
  }

  async acquire(): Promise<void> {
    if (this.permits > 0) {
      this.permits--;
      return;
    }

    return new Promise<void>((resolve) => {
      this.waiting.push(resolve);
    });
  }

  release(): void {
    if (this.waiting.length > 0) {
      const next = this.waiting.shift();
      if (next) {
        next();
      }
    } else {
      this.permits++;
    }
  }

  /**
   * Execute a function with semaphore protection
   */
  async withLock<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }

  /**
   * Get current available permits
   */
  get availablePermits(): number {
    return this.permits;
  }

  /**
   * Get number of waiting tasks
   */
  get waitingCount(): number {
    return this.waiting.length;
  }
}
