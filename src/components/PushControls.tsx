"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, Download, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PushControlsProps {
  lang: "bn" | "en";
  isSignedIn: boolean;
  userDistrict?: string | null;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export default function PushControls({
  lang,
  isSignedIn,
  userDistrict,
}: PushControlsProps) {
  const [canInstall, setCanInstall] = useState(false);
  const [installing, setInstalling] = useState(false);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  const [pushSupported, setPushSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const nav = navigator as Navigator & { install?: () => Promise<void> };
    const supportsWebInstall = typeof nav.install === "function";
    if (supportsWebInstall) {
      setCanInstall(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      if (!supportsWebInstall) {
        setCanInstall(true);
      }
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    if ("serviceWorker" in navigator && "PushManager" in window) {
      setPushSupported(true);
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setSubscribed(Boolean(sub)))
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  async function handleInstall() {
    if (installing) return;
    setInstalling(true);
    const nav = navigator as Navigator & { install?: () => Promise<void> };
    try {
      if (typeof nav.install === "function") {
        await nav.install();
        setCanInstall(false);
      } else if (deferredPromptRef.current) {
        const promptEvent = deferredPromptRef.current;
        deferredPromptRef.current = null;
        await promptEvent.prompt();
        await promptEvent.userChoice;
        setCanInstall(false);
      }
    } catch {
      // User canceled or installation unavailable; keep available if retryable.
    } finally {
      setInstalling(false);
    }
  }

  async function handleTogglePush() {
    if (!pushSupported || busy) return;
    setBusy(true);
    setStatusMsg(null);

    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();

      if (existing) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
        setSubscribed(false);
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatusMsg(
          lang === "bn" ? "নোটিফিকেশন অনুমতি দিন" : "Permission denied"
        );
        return;
      }

      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        setStatusMsg("Missing VAPID key");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sub.toJSON(),
          district: userDistrict,
        }),
      });

      if (!res.ok) {
        setStatusMsg(lang === "bn" ? "সাবস্ক্রাইব ব্যর্থ" : "Subscribe failed");
        return;
      }
      setSubscribed(true);
    } catch {
      setStatusMsg(lang === "bn" ? "সাবস্ক্রাইব করা যায়নি" : "Push error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSendTest() {
    if (busy) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/push/notify", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        sent?: number;
        error?: string;
      };
      if (res.ok && (data.sent ?? 0) > 0) {
        setStatusMsg(lang === "bn" ? "টেস্ট পাঠানো হয়েছে" : "Test sent");
      } else {
        setStatusMsg(data.error || "Test failed");
      }
    } catch {
      setStatusMsg("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1.5 group-data-[collapsible=icon]:hidden">
      {canInstall && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-disabled={installing}
          onClick={handleInstall}
          className="w-full justify-start gap-1.5"
        >
          <Download className="size-3.5" aria-hidden="true" />
          <span>{lang === "bn" ? "অ্যাপ ইনস্টল" : "Install App"}</span>
        </Button>
      )}

      {isSignedIn && pushSupported && userDistrict && (
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={subscribed ? "secondary" : "outline"}
            size="xs"
            disabled={busy}
            onClick={handleTogglePush}
            className="flex-1 justify-start gap-1.5"
          >
            {subscribed ? (
              <Bell className="size-3.5 text-emerald-500" aria-hidden="true" />
            ) : (
              <BellOff className="size-3.5" aria-hidden="true" />
            )}
            <span className="truncate">
              {subscribed
                ? lang === "bn"
                  ? `অ্যালার্ট চালু (${userDistrict})`
                  : `Alerts On (${userDistrict})`
                : lang === "bn"
                  ? `অ্যালার্ট চালু করুন`
                  : `Enable Alerts`}
            </span>
          </Button>
          {subscribed && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={busy}
              onClick={handleSendTest}
              title={lang === "bn" ? "টেস্ট নোটিফিকেশন" : "Send test notification"}
              aria-label={lang === "bn" ? "টেস্ট নোটিফিকেশন" : "Send test notification"}
            >
              <Send className="size-3" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {statusMsg && (
        <p className="text-[10px] text-muted-foreground">{statusMsg}</p>
      )}
    </div>
  );
}
