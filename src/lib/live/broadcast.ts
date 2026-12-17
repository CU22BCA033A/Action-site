import "server-only";
import { supabaseOrigin } from "@/lib/supabase-url";
import { after } from "next/server";
import { getEnv } from "@/lib/env";
import { serviceHeaders } from "@/lib/supabase-admin";
import type { LiveEvent } from "./types";

export function channelName(auctionId: string) {
  return `auction:${auctionId}`;
}

/**
 * Sends one event on the auction's public broadcast channel through the
 * Supabase Realtime REST endpoint. Never throws: clients also poll, so a
 * dropped event only delays an update by a few seconds.
 */
/**
 * Tells live screens that something changed. Inside a request it runs after
 * the response is sent, so the admin's or owner's button never waits for it;
 * screens also poll, so a missed message only costs a few seconds.
 */
export async function broadcast(auctionId: string, event: LiveEvent): Promise<void> {
  const env = getEnv();
  if (!env.realtimeEnabled) return;
  try {
    after(() => send(auctionId, event));
    return;
  } catch {
    // Outside a request (scripts, tests): send now.
  }
  await send(auctionId, event);
}

async function send(auctionId: string, event: LiveEvent): Promise<void> {
  const env = getEnv();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    await fetch(`${supabaseOrigin(env.NEXT_PUBLIC_SUPABASE_URL)}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: serviceHeaders(env.SUPABASE_SERVICE_ROLE_KEY!, { "Content-Type": "application/json" }),
      body: JSON.stringify({ messages: [{ topic: channelName(auctionId), event: "update", payload: event, private: false }] }),
      signal: controller.signal,
      cache: "no-store",
    });
  } catch {
    // Polling covers a missed broadcast.
  } finally {
    clearTimeout(timer);
  }
}
