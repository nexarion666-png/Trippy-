import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { randomUUID } from "node:crypto";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AiBinding = {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
};

const MODEL = "@cf/meta/llama-3.2-11b-vision-instruct";

let modelLicenseAccepted = false;
let modelLicenseAcceptance: Promise<void> | null = null;

async function ensureModelLicenseAccepted(ai: AiBinding): Promise<void> {
  if (modelLicenseAccepted) return;
  if (!modelLicenseAcceptance) {
    modelLicenseAcceptance = (async () => {
      await ai.run(MODEL, { prompt: "agree" });
      modelLicenseAccepted = true;
    })();
  }
  try {
    await modelLicenseAcceptance;
  } catch (error) {
    modelLicenseAcceptance = null;
    throw error;
  }
}
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getAi(): Promise<AiBinding | null> {
  try {
    const context = await getCloudflareContext({ async: true }) as unknown as { env?: { AI?: AiBinding } };
    return context.env?.AI ?? null;
  } catch (error) {
    console.error("Unable to access Cloudflare Workers AI binding:", error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  const questId = String(form.get("questId") ?? "");
  const proofType = String(form.get("proofType") ?? "");
  if (!uuidPattern.test(questId)) return NextResponse.json({ error: "Select a valid task." }, { status: 400 });

  const db = getSupabaseAdmin();
  const [{ data: profile }, { data: quest, error: questError }, { data: existing }] = await Promise.all([
    db.from("trippy_profiles").select("x_username,onboarding_completed_at").eq("x_user_id", xUserId).maybeSingle(),
    db.from("trippy_quests").select("id,title,description,task_url,task_type,is_active,starts_at,ends_at,reward_usdt,reward_trippy_tokens").eq("id", questId).maybeSingle(),
    db.from("trippy_user_quests").select("id,status,opened_at").eq("x_user_id", xUserId).eq("quest_id", questId).maybeSingle()
  ]);
  if (!profile?.onboarding_completed_at) return NextResponse.json({ error: "Complete onboarding first." }, { status: 403 });
  if (questError) return NextResponse.json({ error: "Unable to load this task." }, { status: 500 });
  const now = Date.now();
  if (!quest || !quest.is_active || (quest.starts_at && new Date(quest.starts_at).getTime() > now) || (quest.ends_at && new Date(quest.ends_at).getTime() <= now)) {
    return NextResponse.json({ error: "This task is not currently available." }, { status: 404 });
  }
  if (!existing?.opened_at) return NextResponse.json({ error: "Open the task link before submitting proof." }, { status: 400 });
  if (["claimed", "approved"].includes(existing.status)) return NextResponse.json({ error: "This task has already been completed." }, { status: 409 });
  if (existing.status === "submitted") return NextResponse.json({ error: "Your proof is already awaiting review." }, { status: 409 });

  let proofUrl = "";
  let aiReviewStatus: "approved" | "needs_review" | "unavailable" = "needs_review";
  let aiReviewNote = "This submission requires admin review.";

  if (quest.task_type === "comment") {
    if (proofType !== "comment_url") return NextResponse.json({ error: "Paste the link to your published X comment." }, { status: 400 });
    const commentUrl = String(form.get("commentUrl") ?? "").trim();
    let parsed: URL;
    try { parsed = new URL(commentUrl); } catch { return NextResponse.json({ error: "Enter a valid X comment link." }, { status: 400 }); }
    if (!["x.com", "www.x.com", "twitter.com", "www.twitter.com"].includes(parsed.hostname.toLowerCase()) ||
        !/^\/(?:[^/]+)\/status\/\d+/.test(parsed.pathname) || commentUrl.length > 2048) {
      return NextResponse.json({ error: "Use the direct link to your published X comment." }, { status: 400 });
    }
    proofUrl = parsed.toString();
    aiReviewStatus = "needs_review";
    aiReviewNote = "Comment links are sent to the admin review queue.";
  } else {
    if (proofType !== "screenshot") return NextResponse.json({ error: "Upload a screenshot as proof." }, { status: 400 });
    const file = form.get("screenshot");
    if (!(file instanceof File) || !allowedTypes.has(file.type) || file.size < 1 || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Upload a JPG, PNG or WebP screenshot up to 5 MB." }, { status: 400 });
    }
    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const objectPath = `${xUserId}/${questId}/${randomUUID()}.${extension}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await db.storage.from("trippy-quest-proofs").upload(objectPath, bytes, {
      contentType: file.type,
      upsert: false,
      cacheControl: "3600"
    });
    if (uploadError) {
      console.error("Quest proof upload failed:", uploadError);
      return NextResponse.json({ error: "Could not upload your screenshot. Please try again." }, { status: 500 });
    }
    proofUrl = objectPath;

    const ai = await getAi();
    if (!ai) {
      aiReviewStatus = "unavailable";
      aiReviewNote = "AI verification is unavailable; sent to admin review.";
    } else {
      try {
        await ensureModelLicenseAccepted(ai);
        const imageData = `data:${file.type};base64,${bytes.toString("base64")}`;
        const taskName = ({ like: "Like", repost: "Repost", follow: "Follow", website: "website task" } as Record<string, string>)[quest.task_type] ?? "task";
        const prompt = [
          "You are checking evidence submitted for a social media reward task.",
          `Task type: ${taskName}.`,
          `Expected connected X username: @${profile.x_username ?? "unknown"}.`,
          `Task destination: ${quest.task_url ?? "not provided"}.`,
          `Task description: ${quest.description}.`,
          "Look only for visible evidence that this screenshot clearly shows the requested action and, when visible, the connected X account. Do not guess. A screenshot is not cryptographic proof.",
          "Reply with exactly PASS only when the requested action is clearly visible and matches the task. Otherwise reply with REVIEW."
        ].join("\n");
        const output = await ai.run(MODEL, {
          messages: [{ role: "user", content: prompt }],
          image: imageData,
          max_tokens: 24,
          temperature: 0
        }) as { response?: string; result?: string };
        const verdict = String(output?.response ?? output?.result ?? "").trim();
        if (/^PASS\b/i.test(verdict)) {
          aiReviewStatus = "approved";
          aiReviewNote = "AI found the requested action clearly visible. This is an image-based check, not independent confirmation from X.";
        } else {
          aiReviewStatus = "needs_review";
          aiReviewNote = "AI could not confidently verify the screenshot; sent to admin review.";
        }
      } catch (error) {
        console.error("Workers AI quest screenshot check failed:", error);
        aiReviewStatus = "unavailable";
        aiReviewNote = "Workers AI could not process this screenshot; sent to admin review.";
      }
    }
  }

  const { error: saveError } = await db.from("trippy_user_quests").upsert({
    x_user_id: xUserId,
    quest_id: questId,
    status: "submitted",
    proof_url: proofUrl,
    proof_type: proofType,
    ai_review_status: aiReviewStatus,
    ai_review_note: aiReviewNote,
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }, { onConflict: "x_user_id,quest_id" });
  if (saveError) {
    console.error("Quest proof record failed:", saveError);
    return NextResponse.json({ error: "Your proof could not be recorded. Please contact Trippy support." }, { status: 500 });
  }

  if (aiReviewStatus === "approved") {
    const { error: approvalError } = await db.rpc("trippy_admin_review_quest", {
      p_user_quest_id: existing?.id,
      p_decision: "approve",
      p_admin_x_user_id: "trippy-ai",
      p_reason: "AI screenshot check passed; visual evidence only."
    });
    if (approvalError) {
      console.error("AI quest approval failed:", approvalError);
      return NextResponse.json({ submitted: true, status: "submitted", message: "Proof received. It is awaiting admin review." });
    }
    return NextResponse.json({ submitted: true, status: "approved", message: "Screenshot check passed. Your reward has been credited." });
  }

  return NextResponse.json({
    submitted: true,
    status: "submitted",
    message: aiReviewStatus === "needs_review" ? "Proof received. It is awaiting admin review." : "AI is unavailable today. Your proof has been sent to admin review."
  });
}
