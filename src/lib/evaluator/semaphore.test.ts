import { describe, it, expect } from 'vitest';
import { Semaphore } from './semaphore';

describe('Semaphore', () => {
  it('should allow acquiring permits up to limit', async () => {
    const semaphore = new Semaphore(3);

    await semaphore.acquire();
    await semaphore.acquire();
    await semaphore.acquire();

    expect(semaphore.availablePermits).toBe(0);
  });

  it('should release permits correctly', async () => {
    const semaphore = new Semaphore(2);

    await semaphore.acquire();
    expect(semaphore.availablePermits).toBe(1);

    semaphore.release();
    expect(semaphore.availablePermits).toBe(2);
  });

  it('should queue waiting tasks when no permits available', async () => {
    const semaphore = new Semaphore(1);
    const order: number[] = [];

    // First task acquires immediately
    await semaphore.acquire();
    order.push(1);

    // Second task waits
    const task2 = semaphore.acquire().then(() => {
      order.push(2);
    });

    expect(semaphore.waitingCount).toBe(1);

    // Release first permit, allowing second task
    semaphore.release();
    await task2;

    expect(order).toEqual([1, 2]);
  });

  it('should execute function with lock correctly', async () => {
    const semaphore = new Semaphore(1);
    const results: number[] = [];

    await Promise.all([
      semaphore.withLock(async () => {
        results.push(1);
        return 1;
      }),
      semaphore.withLock(async () => {
        results.push(2);
        return 2;
      }),
    ]);

    expect(results).toHaveLength(2);
    expect(results).toContain(1);
    expect(results).toContain(2);
  });

  it('should release lock even if function throws', async () => {
    const semaphore = new Semaphore(1);

    try {
      await semaphore.withLock(async () => {
        throw new Error('Test error');
      });
    } catch {
      // Expected
    }

    // Permit should be released
    expect(semaphore.availablePermits).toBe(1);
  });

  it('should maintain concurrency limit', async () => {
    const semaphore = new Semaphore(2);
    let concurrent = 0;
    let maxConcurrent = 0;

    const task = async (id: number) => {
      return semaphore.withLock(async () => {
        concurrent++;
        maxConcurrent = Math.max(maxConcurrent, concurrent);
        await new Promise((resolve) => setTimeout(resolve, 10));
        concurrent--;
        return id;
      });
    };

    await Promise.all([task(1), task(2), task(3), task(4), task(5)]);

    expect(maxConcurrent).toBe(2);
  });
});
