import { ResultMismatchError } from './controls';

export async function verifyResult(reason: string, run: () => Promise<void>): Promise<void> {
  try {
    await run();
  } catch (error) {
    const output = error instanceof Error ? error.message : String(error);
    if (/Target closed|Page crashed|Browser has been closed|ECONNREFUSED|net::/i.test(output)) throw error;
    throw new ResultMismatchError(`${reason}\n${output}`);
  }
}
