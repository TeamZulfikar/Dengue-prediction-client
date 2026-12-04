import { headers } from "next/headers";
import { NextResponse } from "next/server";
import * as webpushMod from "web-push";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { DistrictSummary } from "@/types/dengue";

const webpush =
  (webpushMod as unknown as { default?: typeof webpushMod }).default ?? webpushMod;

function initWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";

  if (!publicKey || !privateKey) {
    throw new Error("VAPID keys are not configured");
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

function isRisingOrHighRisk(d: DistrictSummary): boolean {
  if (d.risk_level === "high") return true;
  if (d.actual_cases !== null && d.pred_blend > d.actual_cases && d.pred_blend >= 20) {
    return true;
  }
  return false;
}

export async function POST(req: Request) {
  try {
    const cronSecret = process.env.PUSH_CRON_SECRET;
    const authHeader = req.headers.get("authorization");
    const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

    const session = isCron
      ? null
      : await auth.api.getSession({ headers: await headers() });

    if (!isCron && !session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    initWebPush();

    const apiBase =
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

    let byDistrict = new Map<string, DistrictSummary>();
    try {
      const res = await fetch(`${apiBase}/districts`, {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const districts = (await res.json()) as DistrictSummary[];
        byDistrict = new Map(districts.map((d) => [d.district, d]));
      }
    } catch {
      if (isCron) {
        return NextResponse.json(
          { error: "Failed to fetch district predictions" },
          { status: 502 }
        );
      }
    }

    const subscriptions = isCron
      ? await prisma.pushSubscription.findMany()
      : await prisma.pushSubscription.findMany({
          where: { userId: session!.user.id },
        });

    if (!isCron && subscriptions.length === 0) {
      return NextResponse.json(
        { error: "No saved subscription found. Toggle alerts off and on again." },
        { status: 400 }
      );
    }

    let sent = 0;
    let removed = 0;
    let lastError: string | null = null;

    for (const sub of subscriptions) {
      const info = byDistrict.get(sub.district);

      if (isCron) {
        if (!info || !isRisingOrHighRisk(info)) continue;
      }

      const title = info
        ? info.risk_level === "high"
          ? `High Dengue Risk: ${info.district}`
          : info.actual_cases !== null && info.pred_blend > info.actual_cases
            ? `Rising Dengue Trend: ${info.district}`
            : `Dengue Update: ${info.district}`
        : `Dengue Alert Test: ${sub.district}`;

      const body = info
        ? `1-week forecast: ${info.pred_blend} cases (observed: ${info.actual_cases ?? "N/A"}).`
        : `Push notifications are active for ${sub.district}.`;

      const payload = JSON.stringify({
        title,
        body,
        url: `/?district=${encodeURIComponent(sub.district)}`,
      });

      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sent += 1;
      } catch (err: unknown) {
        const e = err as { statusCode?: number; body?: string; message?: string };
        if (e?.statusCode === 404 || e?.statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } });
          removed += 1;
        } else {
          lastError = e?.body || e?.message || "Push delivery failed";
        }
      }
    }

    if (sent === 0 && lastError) {
      return NextResponse.json({ error: lastError }, { status: 500 });
    }

    return NextResponse.json({ ok: true, sent, removed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Push error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
