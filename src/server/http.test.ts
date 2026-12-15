// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { fail, ok, PayloadTooLargeError, readJson, withErrors } from "./http";

const req = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://localhost/x", {
    method: "POST",
    body,
    headers: { "content-type": "application/json", ...headers },
  });

describe("http helpers", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ok() and fail() build the envelope with no-store caching", async () => {
    const a = ok({ x: 1 }, 201);
    expect(a.status).toBe(201);
    expect(a.headers.get("cache-control")).toBe("no-store");
    expect(await a.json()).toEqual({ data: { x: 1 } });
    expect(await fail(404, "not_found", "Nope.").json()).toEqual({
      error: { code: "not_found", message: "Nope." },
    });
  });

  it("readJson parses JSON and reports invalid JSON as a result, not a throw", async () => {
    expect(await readJson(req('{"a":1}'), 100)).toEqual({ ok: true, value: { a: 1 } });
    expect(await readJson(req("{"), 100)).toMatchObject({ ok: false });
  });

  it("readJson enforces the byte limit using actual bytes, not the declared length", async () => {
    await expect(readJson(req("x".repeat(101)), 100)).rejects.toBeInstanceOf(PayloadTooLargeError);
    await expect(readJson(req("{}", { "content-length": "999" }), 100)).rejects.toBeInstanceOf(
      PayloadTooLargeError,
    );
    // multi-byte characters count as bytes
    await expect(readJson(req(`"${"é".repeat(60)}"`), 100)).rejects.toBeInstanceOf(
      PayloadTooLargeError,
    );
  });

  it("readJson refuses non-JSON content types (CSRF via HTML forms)", async () => {
    const res = await withErrors(async (r) => {
      await readJson(r, 100);
      return ok(null);
    })(
      new Request("http://localhost/x", {
        method: "POST",
        body: "{}",
        headers: { "content-type": "text/plain" },
      }),
    );
    expect(res.status).toBe(415);
  });

  it("withErrors hides internal error details from the client", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const handler = withErrors(async () => {
      throw new Error('relation "skills" does not exist; secret=abc');
    });
    const res = await handler(req("{}"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("internal");
    expect(JSON.stringify(body)).not.toMatch(/skills|secret/);
    expect(log).toHaveBeenCalled();
  });

  it("withErrors maps PayloadTooLargeError to 413", async () => {
    const res = await withErrors(async () => {
      throw new PayloadTooLargeError();
    })(req("{}"));
    expect(res.status).toBe(413);
  });
});
