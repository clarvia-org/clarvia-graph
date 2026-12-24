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
  drainPendingNotifications,
  getGmailNotifyConfig,
  resetNotifyInternalStateForTests,
  type ContactEntry,
  type FeedbackEntry,
} from "@/lib/notify";

const { privateKey: TEST_PRIVATE_KEY } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

function makeTestSaB64(): string {
  return Buffer.from(
    JSON.stringify({
      client_email: "notify-test@clarvia-test.iam.gserviceaccount.com",
      private_key: TEST_PRIVATE_KEY,
      token_uri: "https://oauth2.googleapis.com/token",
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
  it("returns null when credentials are absent and parses both B64 JSON and split PEM env vars", () => {
    expect(getGmailNotifyConfig({ NODE_ENV: "test" })).toBeNull();

    const fromB64 = getGmailNotifyConfig({
      NODE_ENV: "test",
      NOTIFY_GMAIL_SA_JSON_B64: makeTestSaB64(),
    });
    expect(fromB64).not.toBeNull();
    expect(fromB64?.senderEmail).toBe("contact@clarvia.org");
    expect(fromB64?.toEmails).toEqual(["contact@clarvia.org"]);
    expect(fromB64?.clientEmail).toBe("notify-test@clarvia-test.iam.gserviceaccount.com");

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

describe("MIME email builders and header-injection protection", () => {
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
    expect(decodedBody).toContain("atelier IA pour notre hospice");
  });

  it("omits Reply-To on anonymous feedback and includes it when email is provided", () => {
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
});

describe("Durable outbox delivery for /api/contact and /api/feedback", () => {
  it("delivers contact and feedback alerts to contact@clarvia.org, skips poll leads and legacy entries, and marks self-sends UNREAD", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-notify-ok-"));
    const dataDir = path.join(tmpDir, ".data");
    fs.mkdirSync(dataDir, { recursive: true });
    // Pre-existing legacy entry without a `notification` field must never be emailed.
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
      // 1. Poll lead must be skipped (0 notifications sent)
      const pollRes = await contactPost(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.31" },
          body: JSON.stringify({
            name: "Guide demand poll respondent",
            email: "poll@example.org",
            subject: "Paid admin support interest ($500 pilot): us-bereavement-checklist",
            message: "Offer version: admin-help-500-v1",
            locale: "en",
            inquiryType: "paid_support_interest",
          }),
        }),
      );
      expect(pollRes.status).toBe(200);
      expect(sentRawMimes).toHaveLength(0);

      // 2. Nonprofit services inquiry triggers instant email + UNREAD label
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

      // 3. Experience feedback triggers instant email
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

      // 4. Subsequent drain is idempotent (0 duplicate sends; legacy entry untouched)
      const secondDrain = await drainPendingNotifications({ dataDir });
      expect(secondDrain).toEqual({ configured: true, attempted: 0, sent: 0, failed: 0 });
      expect(sentRawMimes).toHaveLength(2);

      const savedContacts = JSON.parse(
        fs.readFileSync(path.join(dataDir, "contact.json"), "utf-8"),
      ) as ContactEntry[];
      expect(savedContacts).toHaveLength(3);
      expect(savedContacts[0].notification).toBeUndefined();
      expect(savedContacts[1].notification?.status).toBe("skipped");
      expect(savedContacts[2].notification?.status).toBe("sent");
      expect(savedContacts[2].notification?.providerMessageId).toBe("gmail-msg-1");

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

  it("returns 200 and schedules retry when Gmail returns 503, then delivers cleanly on later retry", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-notify-retry-"));
    const dataDir = path.join(tmpDir, ".data");
    const cwdSpy = vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    vi.stubEnv("TURNSTILE_SECRET", "");
    vi.stubEnv("NOTIFY_GMAIL_SA_JSON_B64", makeTestSaB64());

    let failSend = true;
    let sendAttempts = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        if (url === "https://oauth2.googleapis.com/token") {
          return new Response(JSON.stringify({ access_token: "tok-retry", expires_in: 3600 }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        if (url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") {
          sendAttempts += 1;
          if (failSend) {
            return new Response(JSON.stringify({ error: "unavailable" }), { status: 503 });
          }
          return new Response(JSON.stringify({ id: "gmail-recovered-1", labelIds: ["INBOX", "UNREAD"] }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      }),
    );

    try {
      const res = await contactPost(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.41" },
          body: JSON.stringify({
            name: "Partner Org",
            email: "partner@example.org",
            subject: "Partnership",
            message: "We would like to link Clarvia.",
            locale: "en",
          }),
        }),
      );
      expect(res.status).toBe(200);
      expect(sendAttempts).toBe(1);

      // Persisted as pending with backoff
      const contactFile = path.join(dataDir, "contact.json");
      const afterFail = JSON.parse(fs.readFileSync(contactFile, "utf-8")) as ContactEntry[];
      expect(afterFail[0].notification?.status).toBe("pending");
      expect(afterFail[0].notification?.attempts).toBe(1);
      expect(afterFail[0].notification?.lastError).toBe("gmail_send_503");

      // Immediate drain respects backoff and does not hammer Gmail
      const earlyDrain = await drainPendingNotifications({ dataDir });
      expect(earlyDrain).toEqual({ configured: true, attempted: 0, sent: 0, failed: 0 });

      // Simulate backoff elapsed + Gmail healthy again
      afterFail[0].notification!.nextAttemptAt = new Date(Date.now() - 1_000).toISOString();
      fs.writeFileSync(contactFile, JSON.stringify(afterFail, null, 2));
      failSend = false;

      const recovered = await drainPendingNotifications({ dataDir });
      expect(recovered).toEqual({ configured: true, attempted: 1, sent: 1, failed: 0 });
      expect(sendAttempts).toBe(2);

      const afterSuccess = JSON.parse(fs.readFileSync(contactFile, "utf-8")) as ContactEntry[];
      expect(afterSuccess[0].notification?.status).toBe("sent");
      expect(afterSuccess[0].notification?.attempts).toBe(2);
      expect(afterSuccess[0].notification?.providerMessageId).toBe("gmail-recovered-1");
    } finally {
      cwdSpy.mockRestore();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
