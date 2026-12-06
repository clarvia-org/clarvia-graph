import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMAND_POLL_OFFER_VERSION,
  DEMAND_POLL_TASK_IDS,
  isDemandPollPilotPage,
  type DemandPollTaskId,
} from "@/lib/demand-poll";
import { rateLimit } from "@/lib/rate-limit";
import { withNoStoreHeaders } from "@/lib/security-headers";

const limiter = rateLimit("demand-poll", 15, 60_000);

const voteSchema = z.object({
  action: z.literal("vote"),
  slug: z.string().trim().min(1).max(120),
  locale: z.string().trim().min(2).max(10),
  choice: z.enum(["yes", "no"]),
  offerVersion: z.literal(DEMAND_POLL_OFFER_VERSION),
});

const tasksSchema = z.object({
  action: z.literal("tasks"),
  voteId: z.string().uuid(),
  tasks: z.array(z.enum(DEMAND_POLL_TASK_IDS)).max(DEMAND_POLL_TASK_IDS.length),
});

const demandPollSchema = z.discriminatedUnion("action", [voteSchema, tasksSchema]);

export interface DemandPollEntry {
  id: string;
  slug: string;
  locale: string;
  choice: "yes" | "no";
  tasks: DemandPollTaskId[];
  offerVersion: typeof DEMAND_POLL_OFFER_VERSION;
  date: string;
  updatedAt?: string;
}

let writeChain: Promise<void> = Promise.resolve();

function enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
  const result = writeChain.then(fn, fn);
  writeChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

function getPollPaths(): { dataDir: string; pollFile: string } {
  const dataDir = path.join(process.cwd(), ".data");
  return {
    dataDir,
    pollFile: path.join(dataDir, "demand-poll.json"),
  };
}

async function readPollEntries(pollFile: string): Promise<DemandPollEntry[]> {
  try {
    const raw = await fs.readFile(pollFile, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DemandPollEntry[]) : [];
  } catch (err: unknown) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: string }).code === "ENOENT"
    ) {
      return [];
    }
    throw err;
  }
}

export async function POST(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const { allowed, retryAfterMs } = limiter(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: withNoStoreHeaders(
          retryAfterMs ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } : undefined,
        ),
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const parsed = demandPollSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid poll submission";
    return NextResponse.json(
      { error: firstIssue },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const data = parsed.data;
  if (data.action === "vote" && !isDemandPollPilotPage(data.locale, data.slug)) {
    return NextResponse.json(
      { error: "Poll is not active for this guide" },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  try {
    if (data.action === "vote") {
      const voteId = randomUUID();
      await enqueueWrite(async () => {
        const { dataDir, pollFile } = getPollPaths();
        await fs.mkdir(dataDir, { recursive: true });
        const entries = await readPollEntries(pollFile);
        entries.push({
          id: voteId,
          slug: data.slug,
          locale: data.locale,
          choice: data.choice,
          tasks: [],
          offerVersion: data.offerVersion,
          date: new Date().toISOString(),
        });
        await fs.writeFile(pollFile, JSON.stringify(entries, null, 2));
      });

      return NextResponse.json(
        { ok: true, voteId },
        { headers: withNoStoreHeaders() },
      );
    }

    const uniqueTasks = Array.from(new Set(data.tasks));
    const updated = await enqueueWrite(async () => {
      const { dataDir, pollFile } = getPollPaths();
      await fs.mkdir(dataDir, { recursive: true });
      const entries = await readPollEntries(pollFile);
      const idx = entries.findIndex((entry) => entry.id === data.voteId);
      if (idx === -1) {
        return false;
      }
      entries[idx] = {
        ...entries[idx],
        tasks: uniqueTasks,
        updatedAt: new Date().toISOString(),
      };
      await fs.writeFile(pollFile, JSON.stringify(entries, null, 2));
      return true;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Vote record not found" },
        { status: 404, headers: withNoStoreHeaders() },
      );
    }

    return NextResponse.json({ ok: true }, { headers: withNoStoreHeaders() });
  } catch (err: unknown) {
    console.error("Demand poll error:", err);
    return NextResponse.json(
      { error: "Server error" },
      { status: 500, headers: withNoStoreHeaders() },
    );
  }
}
