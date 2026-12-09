import { Composio } from "@composio/core";
import { connectGitHub } from "./connect.ts";

const usage = "Usage: npm run connect [-- --resume <connected-account-id>]";

try {
  const args = process.argv.slice(2);
  let resumeId: string | undefined;
  if (args.length) {
    if (args[0] !== "--resume" || !args[1] || args.length > 2)
      throw new Error(usage);
    resumeId = args[1];
  }

  const apiKey = process.env.COMPOSIO_API_KEY;
  if (!apiKey) throw new Error("Set COMPOSIO_API_KEY in .env.");

  const userId = process.env.COMPOSIO_USER_ID || "default";
  const composio = new Composio({ apiKey });
  // toolkits.authorize() uses a create endpoint Composio retired for managed
  // OAuth, so find or create the GitHub auth config and request a Connect Link.
  const authorize = async (user: string) => {
    const existing = await composio.authConfigs.list({ toolkit: "github" });
    const authConfigId =
      existing.items[0]?.id ??
      (await composio.authConfigs.create("github", {
        type: "use_composio_managed_auth",
        name: "GitHub Auth Config",
      })).id;
    return composio.connectedAccounts.link(user, authConfigId, {
      allowMultiple: true,
    });
  };
  const id = await connectGitHub(
    {
      authorize,
      waitForConnection: (accountId, timeoutMs) =>
        composio.connectedAccounts.waitForConnection(accountId, timeoutMs),
      log: (line) => console.error(line),
    },
    { userId, resumeId, timeoutMs: 120_000 },
  );

  console.log(
    `Connected. Add these to .env:\nCOMPOSIO_GITHUB_ACCOUNT_ID=${id}\nCOMPOSIO_USER_ID=${userId}`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
