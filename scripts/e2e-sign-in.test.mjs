import { describe, expect, it, vi } from "vitest";

// Exercise the real helper without launching a browser. Both navigation
// boundaries evaluate against a concrete URL, including adversarial destinations.
function matches(actual, expected) {
  if (typeof expected === "function") return expected(new URL(actual));
  if (expected instanceof RegExp) return expected.test(actual);
  return actual === expected;
}
vi.mock("@playwright/test", () => ({
  expect(value) {
    if (value && typeof value === "object" && "testURL" in value) {
      return {
        async toHaveURL(expected) {
          if (!matches(value.url(), expected)) throw new Error("Unexpected navigation URL");
        },
      };
    }
    return expect(value);
  },
}));

import { signIn } from "../e2e/helpers";

function pageAt(destination) {
  let current = "http://localhost:3100/";
  return {
    testURL: true,
    url: () => current,
    goto: async (path) => {
      current = new URL(path, current).href;
    },
    getByLabel: () => ({ fill: async () => {} }),
    getByRole: () => ({
      click: async () => {
        current = destination;
      },
    }),
    waitForResponse: async () => ({ ok: () => true }),
    waitForURL: async (expected) => {
      if (!matches(current, expected)) throw new Error("Unexpected navigation URL");
    },
  };
}

describe("sign-in destination verification", () => {
  it("accepts the exact default destination after login", async () => {
    await signIn(pageAt("http://localhost:3100/profile"), "test@example.com");
  });

  it("treats backslashes and every regex metacharacter in the query as literal URL data", async () => {
    const next = "/profile?view=a+b&filter=[x]&literal=\\d.*(ok)^${value}|end";
    const destination = new URL(next, "http://localhost:3100").href;
    await signIn(pageAt(destination), "test@example.com", next);
  });

  it("accepts a literal backslash query without interpreting a regex escape", async () => {
    const next = "/profile?literal=\\d";
    await signIn(pageAt(new URL(next, "http://localhost:3100").href), "test@example.com", next);
  });

  it("rejects a different query even when regex alternation would match", async () => {
    await expect(
      signIn(
        pageAt("http://localhost:3100/profile?view=attacker"),
        "test@example.com",
        "/profile?view=expected|attacker",
      ),
    ).rejects.toThrow("Unexpected navigation URL");
  });

  it("rejects a different path with the expected suffix", async () => {
    await expect(
      signIn(pageAt("http://localhost:3100/other/profile"), "test@example.com"),
    ).rejects.toThrow("Unexpected navigation URL");
  });

  it("rejects a different origin with the expected path", async () => {
    await expect(
      signIn(pageAt("https://untrusted.example/profile"), "test@example.com"),
    ).rejects.toThrow("Unexpected navigation URL");
  });
});
