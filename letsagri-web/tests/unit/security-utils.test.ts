import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeShouldFallback,
  isSameOriginRequest,
  sanitizeNextPath,
} from "../../src/lib/security-utils.ts";

describe("sanitizeNextPath", () => {
  it("allows safe relative paths", () => {
    assert.equal(sanitizeNextPath("/dashboard"), "/dashboard");
    assert.equal(sanitizeNextPath("/communities?tab=posts"), "/communities?tab=posts");
  });

  it("blocks open-redirect and control-character payloads", () => {
    assert.equal(sanitizeNextPath("https://evil.example"), null);
    assert.equal(sanitizeNextPath("//evil.example"), null);
    assert.equal(sanitizeNextPath("/\\evil.example"), null);
    assert.equal(sanitizeNextPath("/ok\r\nSet-Cookie: bad=1"), null);
    assert.equal(sanitizeNextPath(""), null);
    assert.equal(sanitizeNextPath(null), null);
  });
});

describe("isSameOriginRequest", () => {
  it("allows same-origin and non-browser requests without Origin", () => {
    assert.deepEqual(
      isSameOriginRequest({ secFetchSite: null, origin: null, host: "letsagri.com", forwardedHost: null }),
      { allowed: true }
    );
    assert.deepEqual(
      isSameOriginRequest({
        secFetchSite: "same-origin",
        origin: "https://www.letsagri.com",
        host: "www.letsagri.com",
        forwardedHost: null,
      }),
      { allowed: true }
    );
    assert.deepEqual(
      isSameOriginRequest({
        secFetchSite: "same-origin",
        origin: "https://app.letsagri.com",
        host: "127.0.0.1:3000",
        forwardedHost: "app.letsagri.com",
      }),
      { allowed: true }
    );
  });

  it("blocks cross-site, mismatched, and malformed origins", () => {
    assert.equal(
      isSameOriginRequest({
        secFetchSite: "cross-site",
        origin: "https://evil.example",
        host: "www.letsagri.com",
        forwardedHost: null,
      }).allowed,
      false
    );
    assert.equal(
      isSameOriginRequest({
        secFetchSite: "same-site",
        origin: "https://sub.evil.example",
        host: "www.letsagri.com",
        forwardedHost: null,
      }).allowed,
      false
    );
    assert.equal(
      isSameOriginRequest({
        secFetchSite: null,
        origin: "not-a-url",
        host: "www.letsagri.com",
        forwardedHost: null,
      }).allowed,
      false
    );
  });
});

describe("computeShouldFallback", () => {
  it("always allows preview when backend URL is unconfigured", () => {
    assert.equal(computeShouldFallback("unconfigured", { nodeEnv: "production" }), true);
  });

  it("never masks real backend HTTP errors", () => {
    assert.equal(
      computeShouldFallback("http_error", { allowFallback: "true", nodeEnv: "development" }),
      false
    );
  });

  it("fails closed in production when unreachable unless explicitly opted in", () => {
    assert.equal(computeShouldFallback("unreachable", { nodeEnv: "production" }), false);
    assert.equal(
      computeShouldFallback("unreachable", { allowFallback: "false", nodeEnv: "development" }),
      false
    );
    assert.equal(
      computeShouldFallback("unreachable", { allowFallback: "true", nodeEnv: "production" }),
      true
    );
    assert.equal(computeShouldFallback("unreachable", { nodeEnv: "development" }), true);
  });
});
