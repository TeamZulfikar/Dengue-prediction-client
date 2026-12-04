import { headers } from "next/headers";
import { NextResponse } from "next/server";
import webpush from "web-push";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { DistrictSummary } from "@/types/dengue";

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

  const res = await fetch(`${apiBase}/districts`, { cache: "no-store" });
  if (!res.ok) {
    return NextResponse.json(
      { error: "Failed to fetch district predictions" },
      { status: 502 }
    );
  }
  const districts = (await res.json()) as DistrictSummary[];
  const byDistrict = new Map(districts.map((d) => [d.district, d]));

  const subscriptions = isCron
    ? await prisma.pushSubscription.findMany()
    : await prisma.pushSubscription.findMany({
        where: { userId: session!.user.id },
      });

  let sent = 0;
  let removed = 0;

  for (const sub of subscriptions) {
    const info = byDistrict.get(sub.district);
    if (!info) continue;

    // For scheduled/cron runs, notify only when the user's district is high risk or rising.
    if (isCron && !isRisingOrHighRisk(info)) continue;

    const actualText = info.actual_cases ?? "N/A";
    const trendUp =
      info.actual_cases !== null && info.pred_blend > info.actual_cases;
    const title =
      info.risk_level === "high"
        ? `High Dengue Risk: ${info.district}`
        : trendUp
          ? `Rising Dengue Trend: ${info.district}`
          : `Dengue Update: ${info.district}`;

    const payload = JSON.stringify({
      title,
      body: `1-week forecast: ${info.pred_blend} cases (observed: ${actualText}).`,
      url: `/?district=${encodeURIComponent(info.district)}`,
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
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) {
        await prisma.pushSubscription.delete({ where: { id: sub.id } });
        removed += 1;
      }
    }
  }

  return NextResponse.json({ ok: true, sent, removed });
}
