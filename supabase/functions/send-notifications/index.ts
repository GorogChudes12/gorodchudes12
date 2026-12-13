import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function decodeBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeBase64Url(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function createVapidKeyPair(publicKey: string, privateKey: string) {
  const rawPublic = decodeBase64Url(publicKey);
  const rawPrivate = decodeBase64Url(privateKey);

  if (rawPublic.length !== 65 || rawPublic[0] !== 4 || rawPrivate.length !== 32) {
    throw new Error("VAPID keys have an invalid format. Check VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.");
  }

  const x = encodeBase64Url(rawPublic.slice(1, 33));
  const y = encodeBase64Url(rawPublic.slice(33, 65));
  const d = encodeBase64Url(rawPrivate);

  return await webpush.importVapidKeys({
    publicKey: {
      kty: "EC",
      crv: "P-256",
      x,
      y,
      ext: true,
      key_ops: ["verify"],
    },
    privateKey: {
      kty: "EC",
      crv: "P-256",
      x,
      y,
      d,
      ext: true,
      key_ops: ["sign"],
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: cors });
  }

  try {
    const url = Deno.env.get("PROJECT_URL");
    const serviceKey = Deno.env.get("SERVICE_ROLE_KEY");
    const vapidSubject = Deno.env.get("VAPID_SUBJECT");
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");

    if (!url || !serviceKey || !vapidSubject || !vapidPublicKey || !vapidPrivateKey) {
      throw new Error("One or more Edge Function secrets are missing.");
    }

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\\s+/i, "");
    if (!token || token === authHeader) {
      return new Response("Unauthorized", { status: 401, headers: cors });
    }

    const adminClient = createClient(url, serviceKey);
    const { data: { user }, error: userError } = await adminClient.auth.getUser(token);
    if (userError || !user) {
      return new Response("Unauthorized", { status: 401, headers: cors });
    }

    const { data: admin, error: adminError } = await adminClient
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) throw adminError;
    if (!admin) return new Response("Forbidden", { status: 403, headers: cors });

    const body = await req.json();
    const payload = JSON.stringify({
      title: String(body.title || "Город ЧУДЕС").slice(0, 80),
      body: String(body.message || "На сайте появились обновления.").slice(0, 180),
      url: String(body.url || "/"),
    });

    const { data: subs, error: subsError } = await adminClient
      .from("push_subscriptions")
      .select("endpoint,p256dh,auth");

    if (subsError) throw subsError;

    if (!subs || subs.length === 0) {
      return new Response(JSON.stringify({ sent: 0, removed: 0, failed: 0, message: "No subscriptions found." }), {
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const vapidKeys = await createVapidKeyPair(vapidPublicKey, vapidPrivateKey);
    const appServer = await webpush.ApplicationServer.new({
      contactInformation: vapidSubject,
      vapidKeys,
    });

    const stale: string[] = [];
    let sent = 0;
    let failed = 0;

    await Promise.all(subs.map(async (sub) => {
      try {
        const subscriber = appServer.subscribe({
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        });
        await subscriber.pushTextMessage(payload, {
          ttl: 3600,
          urgency: webpush.Urgency.High,
        });
        sent++;
      } catch (error) {
        failed++;
        if (error instanceof webpush.PushMessageError && error.isGone()) {
          stale.push(sub.endpoint);
        }
        console.error("Push delivery failed:", error instanceof Error ? error.message : String(error));
      }
    }));

    if (stale.length) {
      const { error: deleteError } = await adminClient
        .from("push_subscriptions")
        .delete()
        .in("endpoint", stale);
      if (deleteError) console.error("Could not remove expired subscriptions:", deleteError.message);
    }

    return new Response(JSON.stringify({ sent, removed: stale.length, failed }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("send-notifications error:", error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : "Push failed",
    }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
