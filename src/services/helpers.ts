import { APP_CONFIG } from '@/src/constants/config';

export async function withDelay<T>(result: T, delayMs = APP_CONFIG.requestDelayMs): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  return result;
}
