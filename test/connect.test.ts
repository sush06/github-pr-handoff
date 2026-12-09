import assert from "node:assert/strict";
import test from "node:test";
import {
  ConnectionRequestFailedError,
  ConnectionRequestTimeoutError,
} from "@composio/core";
import { connectGitHub, type ConnectDeps } from "../src/connect.ts";

const options = { userId: "default", timeoutMs: 120_000 };

function deps(overrides: Partial<ConnectDeps> = {}) {
  const calls: string[] = [];
  const logs: string[] = [];
  const base: ConnectDeps = {
    authorize: async (userId) => {
      calls.push(`authorize:${userId}`);
      return { id: "ca_new", redirectUrl: "https://connect.example/ca_new" };
    },
    waitForConnection: async (id, timeoutMs) => {
      calls.push(`wait:${id}:${timeoutMs}`);
      return { id };
    },
    log: (line) => logs.push(line),
  };
  return { deps: { ...base, ...overrides }, calls, logs };
}

test("creates a link, shows it, and returns the active account ID", async () => {
  const { deps: d, calls, logs } = deps();
  assert.equal(await connectGitHub(d, options), "ca_new");
  assert.deepEqual(calls, ["authorize:default", "wait:ca_new:120000"]);
  assert.match(logs.join("\n"), /https:\/\/connect\.example\/ca_new/);
});

test("resumes on the same ID without creating a new link", async () => {
  const { deps: d, calls } = deps();
  assert.equal(
    await connectGitHub(d, { ...options, resumeId: "ca_old" }),
    "ca_old",
  );
  assert.deepEqual(calls, ["wait:ca_old:120000"]);
});

test("a local timeout tells the user how to resume the same request", async () => {
  const { deps: d } = deps({
    waitForConnection: async () => {
      throw new ConnectionRequestTimeoutError();
    },
  });
  await assert.rejects(
    connectGitHub(d, options),
    /npm run connect -- --resume ca_new/,
  );
});

test("an expired link asks for a new one", async () => {
  const { deps: d } = deps({
    waitForConnection: async () => {
      throw new ConnectionRequestFailedError("expired", {
        meta: { status: "EXPIRED" },
      });
    },
  });
  await assert.rejects(connectGitHub(d, options), /expired.*for a new one/);
});

test("other failures report the status and reason", async () => {
  const { deps: d } = deps({
    waitForConnection: async () => {
      throw new ConnectionRequestFailedError("failed", {
        meta: { status: "FAILED", statusReason: "access_denied" },
      });
    },
  });
  await assert.rejects(
    connectGitHub(d, options),
    /ca_new is FAILED \(access_denied\)/,
  );
});
