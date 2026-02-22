type UnauthorizedHandler = () => Promise<void> | void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let unauthorizedInFlight: Promise<void> | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  unauthorizedHandler = handler;
}

export async function runUnauthorizedHandler(): Promise<void> {
  if (!unauthorizedHandler) {
    return;
  }

  if (unauthorizedInFlight) {
    await unauthorizedInFlight;
    return;
  }

  unauthorizedInFlight = Promise.resolve(unauthorizedHandler()).finally(() => {
    unauthorizedInFlight = null;
  });

  await unauthorizedInFlight;
}
