import { Composio } from "@composio/core";
import { createBrief } from "./brief.ts";

try {
  const [repository, ...extra] = process.argv.slice(2);
  if (!repository || extra.length)
    throw new Error("Usage: npm run brief -- owner/repo");

  const apiKey = process.env.COMPOSIO_API_KEY;
  const connectedAccountId = process.env.COMPOSIO_GITHUB_ACCOUNT_ID;
  if (!apiKey || !connectedAccountId) {
    throw new Error(
      "Set COMPOSIO_API_KEY and COMPOSIO_GITHUB_ACCOUNT_ID in .env.",
    );
  }

  const composio = new Composio({ apiKey });
  const userId = process.env.COMPOSIO_USER_ID || undefined;
  console.log(
    await createBrief(
      (params) => composio.tools.proxyExecute(params),
      { connectedAccountId, userId },
      repository,
    ),
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
