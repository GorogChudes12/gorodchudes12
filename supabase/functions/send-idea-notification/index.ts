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
  if (rawPublic.length !== 65 || rawPublic[0] !== 4 || rawPrivate.length !== 32) throw new Error("Invalid VAPID key format.");
  const x = encodeBase64Url(rawPublic.slice(1, 33));
  const y = encodeBase64Url(rawPublic.slice(33, 65));
  const d = encodeBase64Url(rawPrivate);
  return await webpush.importVapidKeys({
    publicKey: { kty: "EC", crv: "P-256", x, y, ext: true, key_ops: ["verify"] },
    privateKey: { kty: "EC", crv: "P-256", x, y, d, ext: true, key_ops: ["sign"] },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  try {
    const url = Deno.env.get("PROJECT_URL");
    const serviceKey = Deno.env.get("SERVICE_ROLE_KEY");
    const vapidSubject = Deno.env.get("VAPID_SUBJECT");
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");
    if (!url || !serviceKey || !vapidSubject || !vapidPublicKey || !vapidPrivateKey) throw new Error("Missing Edge Function secrets.");

    const body = await req.json();
    const ideaId = body.idea_id;
    if ((typeof ideaId !== "string" && typeof ideaId !== "number") || String(ideaId).length > 100) {
      return new Response(JSON.stringify({ error: "Invalid idea id." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }

    const adminClient = createClient(url, serviceKey);
    const recentCutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { data: idea, error: ideaError } = await adminClient
      .from("idea_submissions")
      .select("id,name,school_class,category,created_at,notification_sent_at")
      .eq("id", ideaId)
      .gte("created_at", recentCutoff)
      .maybeSingle();
    if (ideaError) throw ideaError;
    if (!idea) return new Response(JSON.stringify({ sent: 0, message: "Idea not found or too old." }), { status: 404, headers: { ...cors, "Content-Type": "application/json" } });

    const { data: subs, error: subsError } = await adminClient
      .from("admin_push_subscriptions").select("endpoint,p256dh,auth");
    if (subsError) throw subsError;
    if (!subs || subs.length === 0) return new Response(JSON.stringify({ sent: 0, failed: 0, message: "No administrator devices are subscribed." }), { headers: { ...cors, "Content-Type": "application/json" } });

    const { data: claimed, error: claimError } = await adminClient
      .from("idea_submissions")
      .update({ notification_sent_at: new Date().toISOString() })
      .eq("id", ideaId)
      .is("notification_sent_at", null)
      .select("id")
      .maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return new Response(JSON.stringify({ sent: 0, failed: 0, duplicate: true }), { headers: { ...cors, "Content-Type": "application/json" } });

    const category = idea.category === "website" ? "Идея для сайта" : "Идея для школы";
    const payload = JSON.stringify({
      title: "Новая идея — «Город ЧУДЕС»",
      body: String(idea.name || "Посетитель") + (idea.school_class ? " · " + idea.school_class : "") + " · " + category,
      url: "https://gorogchudes12.github.io/gorodchudes12/admin.html"
    });
    const vapidKeys = await createVapidKeyPair(vapidPublicKey, vapidPrivateKey);
    const appServer = await webpush.ApplicationServer.new({ contactInformation: vapidSubject, vapidKeys });
    const stale: string[] = [];
    let sent = 0;
    let failed = 0;
    await Promise.all(subs.map(async (sub) => {
      try {
        const subscriber = appServer.subscribe({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } });
        await subscriber.pushTextMessage(payload, { ttl: 3600, urgency: webpush.Urgency.High });
        sent++;
      } catch (error) {
        failed++;
        if (error instanceof webpush.PushMessageError && error.isGone()) stale.push(sub.endpoint);
        console.error("Admin idea push failed:", error instanceof Error ? error.message : String(error));
      }
    }));
    if (stale.length) {
      const { error } = await adminClient.from("admin_push_subscriptions").delete().in("endpoint", stale);
      if (error) console.error("Could not remove expired admin subscriptions:", error.message);
    }
    return new Response(JSON.stringify({ sent, failed, removed: stale.length }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("send-idea-notification error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Push failed" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
