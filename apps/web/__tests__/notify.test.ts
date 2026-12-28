import { generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as contactPost } from "@/app/api/contact/route";
import { POST as feedbackPost } from "@/app/api/feedback/route";
import {
  buildContactEmail,
  buildFeedbackEmail,
  buildMultipartEmailMime,
  createInitialNotificationState,
  drainPendingNotifications,
  formatAddressHeader,
  getGmailNotifyConfig,
  isSafeMimeHeaderEmail,
  resetNotifyInternalStateForTests,
  triggerNotificationDrain,
  type ContactEntry,
  type FeedbackEntry,
} from "@/lib/notify";

const { privateKey: TEST_PRIVATE_KEY } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

function makeTestSaB64(tokenUri = "https://oauth2.googleapis.com/token"): string {
  return Buffer.from(
    JSON.stringify({
      client_email: "notify-test@clarvia-test.iam.gserviceaccount.com",
      private_key: TEST_PRIVATE_KEY,
      token_uri: tokenUri,
    }),
    "utf-8",
  ).toString("base64");
}

function decodeBase64Url(raw: string): string {
  const padded = raw.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64").toString("utf-8");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetNotifyInternalStateForTests();
});

describe("getGmailNotifyConfig", () => {
  it("returns null when credentials are absent, parses B64/split PEM, and honors explicit token URI", () => {
    expect(getGmailNotifyConfig({ NODE_ENV: "test" })).toBeNull();

    const fromB64 = getGmailNotifyConfig({
      NODE_ENV: "test",
      NOTIFY_GMAIL_SA_JSON_B64: makeTestSaB64("https://sa-json.example/token"),
      NOTIFY_GMAIL_TOKEN_URI: "https://explicit.example/token",
    });
    expect(fromB64).not.toBeNull();
    expect(fromB64?.senderEmail).toBe("contact@clarvia.org");
    expect(fromB64?.toEmails).toEqual(["contact@clarvia.org"]);
    expect(fromB64?.clientEmail).toBe("notify-test@clarvia-test.iam.gserviceaccount.com");
    expect(fromB64?.tokenUri).toBe("https://explicit.example/token");

    const fromSplit = getGmailNotifyConfig({
      NODE_ENV: "test",
      NOTIFY_GMAIL_CLIENT_EMAIL: "split@clarvia-test.iam.gserviceaccount.com",
      NOTIFY_GMAIL_PRIVATE_KEY: TEST_PRIVATE_KEY.replace(/\n/g, "\\n"),
      NOTIFY_TO_EMAIL: "contact@clarvia.org, team@clarvia.org",
      NOTIFY_GMAIL_SENDER: "noreply@clarvia.org",
    });
    expect(fromSplit?.privateKey).toContain("-----BEGIN PRIVATE KEY-----\n");
    expect(fromSplit?.senderEmail).toBe("noreply@clarvia.org");
    expect(fromSplit?.toEmails).toEqual(["contact@clarvia.org", "team@clarvia.org"]);
  });
});

describe("MIME email builders and strict RFC 5322 header safety", () => {
  const config = {
    senderEmail: "contact@clarvia.org",
    toEmails: ["contact@clarvia.org"],
  };

  it("tags services and general contact inquiries, sets Reply-To, encodes UTF-8, and strips CRLF injection", () => {
    const { rawMime } = buildContactEmail(
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Élodie\r\nBcc: attacker@evil.example",
        email: "elodie@hospice.example",
        subject: "Demande d'atelier IA\r\nX-Injected: bad",
        message: "Bonjour,\nNous aimerions échanger sur un atelier IA pour notre hospice.",
        locale: "fr",
        inquiryType: "nonprofit_services",
        legalBasis: "art_6_1_b_precontractual",
        privacyPolicyVersion: "2026-12-06",
        date: "2026-12-24T09:30:00.000Z",
      },
      config,
    );

    const [headerBlock, bodyBlock] = rawMime.split("\r\n\r\n");
    expect(headerBlock).toContain('From: "Clarvia Website" <contact@clarvia.org>');
    expect(headerBlock).toContain("To: contact@clarvia.org");
    expect(headerBlock).toContain("Reply-To:");
    expect(headerBlock).toContain("<elodie@hospice.example>");
    expect(headerBlock).toContain("Auto-Submitted: auto-generated");
    expect(headerBlock).toContain(
      "Message-ID: <clarvia-contact-11111111-1111-4111-8111-111111111111@clarvia.org>",
    );
    expect(headerBlock).not.toMatch(/^Bcc:/im);
    expect(headerBlock).not.toMatch(/^X-Injected:/im);

    const decodedBody = Buffer.from(bodyBlock.replace(/\r\n/g, ""), "base64").toString("utf-8");
    expect(decodedBody).toContain("New nonprofit services inquiry from clarvia.org");
    expect(decodedBody).toContain("Bonjour,\r\nNous aimerions échanger");
  });

  it("omits Reply-To for non-ASCII, control-char, or punctuation-malformed emails while retaining them in UTF-8 body", () => {
    const unsafeEmails = [
      "victim@example.com>,bad",
      "foo<bar@baz.com>",
      "user@example.com\x7fextra",
      "a@b.com,other",
      "elodie@hospice.lu\u200b",
      "jörg@müller.de",
    ];

    for (const badEmail of unsafeEmails) {
      expect(isSafeMimeHeaderEmail(badEmail), badEmail).toBe(false);

      const { rawMime } = buildContactEmail(
        {
          id: "44444444-4444-4444-8444-444444444444",
          name: "Test Sender",
          email: badEmail,
          subject: "Hello",
          message: "Need help",
          locale: "en",
          inquiryType: "general",
          legalBasis: "art_6_1_f_inquiry",
          privacyPolicyVersion: "2026-12-06",
          date: "2026-12-24T09:30:00.000Z",
        },
        config,
      );
      const [headers, body] = rawMime.split("\r\n\r\n");
      expect(headers, badEmail).not.toContain("Reply-To:");
      expect(/^[\x0d\x0a\x20-\x7e]+$/.test(headers), `${badEmail} headers must be pure ASCII`).toBe(
        true,
      );
      const decodedBody = Buffer.from(body.replace(/\r\n/g, ""), "base64").toString("utf-8");
      expect(decodedBody).toContain("Reply-To was omitted");
    }
  });

  it("omits Reply-To on anonymous feedback and includes it when email is valid ASCII", () => {
    const anon = buildFeedbackEmail(
      {
        id: "22222222-2222-4222-8222-222222222222",
        hardest: "Finding civil registry deadlines",
        wishExisted: "Clearer step order",
        email: "",
        locale: "en",
        legalBasis: "art_6_1_f_inquiry",
        privacyPolicyVersion: "2026-12-06",
        date: "2026-12-24T09:30:00.000Z",
      },
      config,
    );
    expect(anon.rawMime.split("\r\n\r\n")[0]).not.toContain("Reply-To:");

    const withEmail = buildFeedbackEmail(
      {
        id: "33333333-3333-4333-8333-333333333333",
        hardest: "Cross-border apostille",
        wishExisted: "",
        email: "family@example.org",
        locale: "de",
        legalBasis: "art_6_1_f_inquiry",
        privacyPolicyVersion: "2026-12-06",
        date: "2026-12-24T09:30:00.000Z",
      },
      config,
    );
    expect(withEmail.rawMime.split("\r\n\r\n")[0]).toContain("Reply-To: family@example.org");
  });

  it("builds RFC 2045/5322 multipart/alternative MIME with Base64 UTF-8 parts and CRLF header-injection guards", () => {
    const longNonAsciiFrom = formatAddressHeader(
      "Élodie Müller-Štěpánek Clarvia Care Team Luxembourg",
      "care@clarvia.org",
    );
    const rawMime = buildMultipartEmailMime({
      from: longNonAsciiFrom,
      to: "family@example.org\r\nBcc: attacker@evil.example",
      replyTo: "care@clarvia.org\r\nX-Injected: bad",
      subject: "Clarvia Care — Résumé\r\nX-Subject-Inject: bad",
      messageId: "<msg-1@clarvia.org>\r\nX-Id-Inject: bad",
      textBody: "Plain text body with UTF-8 €149.\r\nSecond line.",
      htmlBody: "<p>HTML body with UTF-8 €149.</p>",
    });

    const splitIdx = rawMime.indexOf("\r\n\r\n");
    expect(splitIdx).toBeGreaterThan(0);
    const headerBlock = rawMime.slice(0, splitIdx);
    const bodyBlock = rawMime.slice(splitIdx + 4);
    expect(headerBlock).toContain("MIME-Version: 1.0");
    expect(headerBlock).toContain("Auto-Submitted: auto-generated");
    expect(headerBlock).toContain("=?UTF-8?B?");
    expect(headerBlock).toContain("\r\n =?UTF-8?B?");
    expect(headerBlock).not.toMatch(/^Bcc:/im);
    expect(headerBlock).not.toMatch(/^X-Injected:/im);
    expect(headerBlock).not.toMatch(/^X-Subject-Inject:/im);
    expect(headerBlock).not.toMatch(/^X-Id-Inject:/im);

    const boundaryMatch = headerBlock.match(
      /Content-Type: multipart\/alternative; boundary="([^"]+)"/,
    );
    expect(boundaryMatch).not.toBeNull();
    const boundary = boundaryMatch![1];
    expect(bodyBlock).toContain(`--${boundary}\r\nContent-Type: text/plain; charset="UTF-8"`);
    expect(bodyBlock).toContain(`--${boundary}\r\nContent-Type: text/html; charset="UTF-8"`);
    expect(bodyBlock.trimEnd().endsWith(`--${boundary}--`)).toBe(true);

    const segments = bodyBlock.split(`--${boundary}`);
    const textB64 = segments[1].split("\r\n\r\n")[1].replace(/\r\n/g, "");
    const htmlB64 = segments[2].split("\r\n\r\n")[1].replace(/\r\n/g, "");
    expect(Buffer.from(textB64, "base64").toString("utf-8")).toBe(
      "Plain text body with UTF-8 €149.\r\nSecond line.",
    );
    expect(Buffer.from(htmlB64, "base64").toString("utf-8")).toBe(
      "<p>HTML body with UTF-8 €149.</p>",
    );
  });
});

describe("Durable outbox delivery, isolation, backoff, and fault tolerance", () => {
  it("anchors runtime lock state on globalThis so separate bundles share locks and caches", () => {
    const state = (globalThis as Record<symbol, unknown>)[Symbol.for("clarvia.notify.state")];
    expect(state).toBeDefined();
  });

  it("delivers contact and feedback alerts to contact@clarvia.org, skips legacy entries, and marks self-sends UNREAD", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-notify-ok-"));
    const dataDir = path.join(tmpDir, ".data");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(
      path.join(dataDir, "contact.json"),
      JSON.stringify(
        [
          {
            name: "Legacy Sender",
            email: "legacy@example.org",
            subject: "Old message",
            message: "Sent before notifications existed",
            locale: "en",
            legalBasis: "art_6_1_f_inquiry",
            privacyPolicyVersion: "2026-12-06",
            date: "2026-12-01T10:00:00.000Z",
          },
        ],
        null,
        2,
      ),
    );

    const cwdSpy = vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    vi.stubEnv("TURNSTILE_SECRET", "");
    vi.stubEnv("NOTIFY_GMAIL_SA_JSON_B64", makeTestSaB64());

    const sentRawMimes: string[] = [];
    const modifyCalls: Array<{ url: string; body: unknown }> = [];
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === "https://oauth2.googleapis.com/token") {
        return new Response(JSON.stringify({ access_token: "tok-123", expires_in: 3600 }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") {
        const parsed = JSON.parse(String(init?.body)) as { raw: string };
        sentRawMimes.push(decodeBase64Url(parsed.raw));
        return new Response(
          JSON.stringify({ id: `gmail-msg-${sentRawMimes.length}`, labelIds: ["SENT", "INBOX"] }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.endsWith("/modify")) {
        modifyCalls.push({ url, body: JSON.parse(String(init?.body)) });
        return new Response(JSON.stringify({ id: "modified" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    try {
      expect(
        createInitialNotificationState(false, "2026-12-26T00:00:00.000Z").status,
      ).toBe("skipped");

      const servicesRes = await contactPost(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.32" },
          body: JSON.stringify({
            name: "Hospice Lead",
            email: "lead@hospice.example",
            subject: "Nonprofit services inquiry",
            message: "We would like to discuss a grant co-application.",
            locale: "en",
            inquiryType: "nonprofit_services",
          }),
        }),
      );
      expect(servicesRes.status).toBe(200);
      expect(sentRawMimes).toHaveLength(1);
      expect(sentRawMimes[0]).toContain("[Clarvia Services] Nonprofit services inquiry - Hospice Lead");
      expect(sentRawMimes[0]).toContain('Reply-To: "Hospice Lead" <lead@hospice.example>');
      expect(modifyCalls).toHaveLength(1);
      expect(modifyCalls[0].body).toEqual({ addLabelIds: ["INBOX", "UNREAD"] });

      const fbRes = await feedbackPost(
        new NextRequest("http://localhost:3000/api/feedback", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.33" },
          body: JSON.stringify({
            hardest: "Coordinating consulate papers",
            wishExisted: "One clear checklist",
            email: "reader@example.org",
            locale: "en",
          }),
        }),
      );
      expect(fbRes.status).toBe(200);
      expect(sentRawMimes).toHaveLength(2);
      expect(sentRawMimes[1]).toContain("[Clarvia Feedback] Experience feedback (en)");
      expect(sentRawMimes[1]).toContain("Reply-To: reader@example.org");

      const secondDrain = await drainPendingNotifications({ dataDir });
      expect(secondDrain).toEqual({ configured: true, attempted: 0, sent: 0, failed: 0 });
      expect(sentRawMimes).toHaveLength(2);

      const savedContacts = JSON.parse(
        fs.readFileSync(path.join(dataDir, "contact.json"), "utf-8"),
      ) as ContactEntry[];
      expect(savedContacts).toHaveLength(2);
      expect(savedContacts[0].notification).toBeUndefined();
      expect(savedContacts[1].notification?.status).toBe("sent");
      expect(savedContacts[1].notification?.providerMessageId).toBe("gmail-msg-1");

      const savedFeedback = JSON.parse(
        fs.readFileSync(path.join(dataDir, "feedback.json"), "utf-8"),
      ) as FeedbackEntry[];
      expect(savedFeedback).toHaveLength(1);
      expect(savedFeedback[0].notification?.status).toBe("sent");
    } finally {
      cwdSpy.mockRestore();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("caches gmail.send-only scope fallback and skips /modify on subsequent self-sends", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-notify-scope-"));
    const cwdSpy = vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    vi.stubEnv("TURNSTILE_SECRET", "");
    vi.stubEnv("NOTIFY_GMAIL_SA_JSON_B64", makeTestSaB64());

    let oauthModify400Calls = 0;
    let oauthSendOnly200Calls = 0;
    let sendCalls = 0;
    let modifyCalls = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url === "https://oauth2.googleapis.com/token") {
          const bodyStr = String(init?.body ?? "");
          const params = new URLSearchParams(bodyStr);
          const assertion = params.get("assertion") || "";
          const claims = JSON.parse(decodeBase64Url(assertion.split(".")[1] || "")) as {
            scope?: string;
          };
          if (claims.scope?.includes("gmail.modify")) {
            oauthModify400Calls += 1;
            return new Response(JSON.stringify({ error: "unauthorized_client" }), { status: 400 });
          }
          oauthSendOnly200Calls += 1;
          return new Response(JSON.stringify({ access_token: "tok-send-only", expires_in: 3600 }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        if (url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") {
          sendCalls += 1;
          return new Response(JSON.stringify({ id: `send-only-${sendCalls}`, labelIds: ["SENT"] }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        if (url.endsWith("/modify")) {
          modifyCalls += 1;
          return new Response(JSON.stringify({ error: "forbidden" }), { status: 403 });
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      }),
    );

    try {
      for (let i = 1; i <= 3; i += 1) {
        const res = await contactPost(
          new NextRequest("http://localhost:3000/api/contact", {
            method: "POST",
            headers: { "content-type": "application/json", "x-forwarded-for": `198.51.100.${50 + i}` },
            body: JSON.stringify({
              name: `Org ${i}`,
              email: `org${i}@example.org`,
              subject: "Inquiry",
              message: `Hello ${i}`,
              locale: "en",
            }),
          }),
        );
        expect(res.status).toBe(200);
      }

      expect(oauthModify400Calls).toBe(1);
      expect(oauthSendOnly200Calls).toBe(1);
      expect(sendCalls).toBe(3);
      expect(modifyCalls).toBe(0);
    } finally {
      cwdSpy.mockRestore();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("bounds HTTP wait during stalled Gmail outages and short-circuits queued items on OAuth failure", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-notify-stall-"));
    const dataDir = path.join(tmpDir, ".data");
    fs.mkdirSync(dataDir, { recursive: true });

    const nowIso = new Date(Date.now() - 1_000).toISOString();
    const seeded: ContactEntry[] = Array.from({ length: 4 }, (_, idx) => ({
      id: `seeded-${idx + 1}`,
      name: `Queued ${idx + 1}`,
      email: `queued${idx + 1}@example.org`,
      subject: "Queued",
      message: "Pending retry",
      locale: "en",
      inquiryType: "general",
      legalBasis: "art_6_1_f_inquiry",
      privacyPolicyVersion: "2026-12-06",
      date: nowIso,
      notification: createInitialNotificationState(true, nowIso),
    }));
    fs.writeFileSync(path.join(dataDir, "contact.json"), JSON.stringify(seeded, null, 2));

    let oauthCalls = 0;
    vi.stubEnv("NOTIFY_GMAIL_SA_JSON_B64", makeTestSaB64());
    vi.stubGlobal(
      "fetch",
      vi.fn((_input: string | URL | Request, init?: RequestInit) => {
        oauthCalls += 1;
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const err = new Error("Aborted");
            err.name = "TimeoutError";
            reject(err);
          });
        });
      }),
    );

    try {
      const startMs = Date.now();
      await triggerNotificationDrain({ dataDir, waitBudgetMs: 120, timeoutMs: 400 });
      const elapsedMs = Date.now() - startMs;
      expect(elapsedMs).toBeLessThan(350);

      // Let the 400ms fetch timeout settle and verify short-circuiting prevented 4 OAuth calls.
      await new Promise((resolve) => setTimeout(resolve, 500));
      expect(oauthCalls).toBe(1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("drains distinct dataDirs independently in parallel and recovers after transient 503", async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-notify-dirs-"));
    const dirA = path.join(tmpRoot, "a");
    const dirB = path.join(tmpRoot, "b");
    fs.mkdirSync(dirA, { recursive: true });
    fs.mkdirSync(dirB, { recursive: true });

    const nowIso = new Date().toISOString();
    const makeEntry = (id: string): ContactEntry => ({
      id,
      name: `Sender ${id}`,
      email: `${id}@example.org`,
      subject: "Hello",
      message: "Message",
      locale: "en",
      inquiryType: "general",
      legalBasis: "art_6_1_f_inquiry",
      privacyPolicyVersion: "2026-12-06",
      date: nowIso,
      notification: createInitialNotificationState(true, nowIso),
    });

    fs.writeFileSync(path.join(dirA, "contact.json"), JSON.stringify([makeEntry("a1")], null, 2));
    fs.writeFileSync(path.join(dirB, "contact.json"), JSON.stringify([makeEntry("b1")], null, 2));

    vi.stubEnv("NOTIFY_GMAIL_SA_JSON_B64", makeTestSaB64());
    let failFirstSend = true;
    let sendCount = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url === "https://oauth2.googleapis.com/token") {
          return new Response(JSON.stringify({ access_token: "tok-dirs", expires_in: 3600 }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        if (url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") {
          sendCount += 1;
          if (failFirstSend) {
            failFirstSend = false;
            return new Response(JSON.stringify({ error: "unavailable" }), { status: 503 });
          }
          return new Response(
            JSON.stringify({ id: `msg-${sendCount}`, labelIds: ["INBOX", "UNREAD"] }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      }),
    );

    try {
      const [resA, resB] = await Promise.all([
        drainPendingNotifications({ dataDir: dirA }),
        drainPendingNotifications({ dataDir: dirB }),
      ]);
      expect(resA.attempted + resB.attempted).toBe(2);
      expect(resA.sent + resB.sent).toBe(1);
      expect(resA.failed + resB.failed).toBe(1);

      // Re-arm the failed entry's nextAttemptAt and recover cleanly
      for (const dir of [dirA, dirB]) {
        const file = path.join(dir, "contact.json");
        const list = JSON.parse(fs.readFileSync(file, "utf-8")) as ContactEntry[];
        if (list[0].notification?.status === "pending") {
          list[0].notification.nextAttemptAt = new Date(Date.now() - 1_000).toISOString();
          fs.writeFileSync(file, JSON.stringify(list, null, 2));
          const recovered = await drainPendingNotifications({ dataDir: dir });
          expect(recovered).toEqual({ configured: true, attempted: 1, sent: 1, failed: 0 });
        }
      }

      const finalA = JSON.parse(
        fs.readFileSync(path.join(dirA, "contact.json"), "utf-8"),
      ) as ContactEntry[];
      const finalB = JSON.parse(
        fs.readFileSync(path.join(dirB, "contact.json"), "utf-8"),
      ) as ContactEntry[];
      expect(finalA[0].notification?.status).toBe("sent");
      expect(finalB[0].notification?.status).toBe("sent");
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
