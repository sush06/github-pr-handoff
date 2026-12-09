import {
  ConnectionRequestFailedError,
  ConnectionRequestTimeoutError,
} from "@composio/core";

export type ConnectDeps = {
  authorize: (
    userId: string,
  ) => Promise<{ id: string; redirectUrl?: string | null }>;
  waitForConnection: (
    connectedAccountId: string,
    timeoutMs: number,
  ) => Promise<{ id: string }>;
  log: (line: string) => void;
};

export type ConnectOptions = {
  userId: string;
  timeoutMs: number;
  // Resume polling an earlier request instead of creating a new link.
  resumeId?: string;
};

/**
 * Connects a GitHub account through Composio and returns its connected-account ID.
 *
 * A timeout only stops local polling. The request stays valid, so the error
 * tells the user how to resume on the same ID instead of starting over.
 */
export async function connectGitHub(
  deps: ConnectDeps,
  { userId, timeoutMs, resumeId }: ConnectOptions,
): Promise<string> {
  let id = resumeId;
  if (!id) {
    const request = await deps.authorize(userId);
    id = request.id;
    if (request.redirectUrl) {
      deps.log(`Open this link to connect GitHub:\n${request.redirectUrl}`);
    }
  }

  deps.log(`Waiting up to ${Math.round(timeoutMs / 1000)}s for ${id}...`);
  try {
    return (await deps.waitForConnection(id, timeoutMs)).id;
  } catch (error) {
    if (error instanceof ConnectionRequestTimeoutError) {
      throw new Error(
        `Still waiting for ${id}. Finish in the browser, then run: npm run connect -- --resume ${id}`,
      );
    }
    if (error instanceof ConnectionRequestFailedError) {
      const status = String(error.meta?.status ?? "FAILED");
      if (status === "EXPIRED") {
        throw new Error(
          `The link for ${id} expired. Run npm run connect for a new one.`,
        );
      }
      const reason = error.meta?.statusReason;
      throw new Error(
        `Connection ${id} is ${status}${reason ? ` (${String(reason)})` : ""}. Run npm run connect to try again.`,
      );
    }
    throw error;
  }
}
