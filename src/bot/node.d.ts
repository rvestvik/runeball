// Minimal typings for the Node APIs the bot CLI uses (avoids adding @types/node).
declare module 'node:worker_threads' {
  export const isMainThread: boolean;
  export const workerData: unknown;
  export const parentPort: { postMessage(v: unknown): void } | null;
  export class Worker {
    constructor(path: string, opts?: { workerData?: unknown });
    once(ev: 'message', fn: (v: never) => void): this;
    once(ev: 'error', fn: (e: Error) => void): this;
  }
}
declare module 'node:os' {
  export function availableParallelism(): number;
}
declare module 'node:fs' {
  export function readFileSync(path: string, enc: 'utf8'): string;
  export function writeFileSync(path: string, data: string): void;
}
