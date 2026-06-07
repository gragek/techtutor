import type { Response } from "express";
import type OpenAI from "openai";
import { logger } from "./logger";

/** Used when the off-topic gate fires (clearly non-tech only). */
export const OFF_TOPIC_CANNED_REPLY =
  "I'm mainly here for technology questions — things like email, Wi‑Fi, your phone, older devices like VCRs, or staying safe online. If you'd like help with something on a device, tell me what you're trying to do and we'll take it step by step.";

const CHUNK_SIZE = 72;

export type OffTopicGateMode = "off" | "relaxed" | "strict";

/**
 * - off: no pre-filter.
 * - relaxed: block only clearly non-tech messages; vintage/legacy electronics stay in scope.
 * - strict (default): same scope rules with a tighter classifier prompt.
 */
export function getOffTopicGateMode(): OffTopicGateMode {
  if (
    process.env.DISABLE_OFF_TOPIC_GATE === "1" ||
    process.env.DISABLE_OFF_TOPIC_GATE === "true"
  ) {
    return "off";
  }
  const raw = process.env.OFF_TOPIC_GATE?.trim().toLowerCase();
  if (raw === "relaxed") return "relaxed";
  if (raw === "off") return "off";
  return "strict";
}

/** Fast path: clearly technology or vintage consumer electronics — never pre-block. */
export function isLikelyInScopeTechQuestion(text: string): boolean {
  const t = text.toLowerCase();
  const vintageGear =
    /\b(vcr|vhs|betamax|camcorder|laserdisc|dvd player|crt|tube tv|answering machine|walkman|discman|floppy|cassette deck|remote control|quasar|magnavox|zenith|rca|jvc|panasonic|toshiba|sharp|sony|philips|ge\b.*\b(tv|radio))\b/;
  const legacyBrands =
    /\b(quasar|commodore|atari|ti-99|ibm pc|apple ii|macintosh classic|palm pilot|blackberry|motorola flip)\b/;
  const howToTech =
    /\b(wifi|wi-fi|email|password|smartphone|iphone|ipad|android|tablet|computer|laptop|printer|router|modem|streaming|zoom|facetime|bluetooth|usb|app store|google play|browser|website|cloud|download|install|update)\b/;
  const deviceSettings =
    /\b(settings|notification|battery|charging|backup|icloud|screen time|pairing|bluetooth pair|home screen|lock screen)\b/;
  const scamSafety =
    /\b(scam|phishing|spam call|fraud|virus|malware|password reset|two.factor|2fa|identity theft)\b/;
  const mediaTech =
    /\b(netflix|hulu|disney\+|youtube|spotify|roku|fire stick|chromecast|apple tv|smart tv|kindle)\b/;
  const whatWasTech =
    /\bwhat\s+was\b/.test(t) &&
    /\b(brand|company|maker|electronics|vcr|tv|television|computer|phone|console|camera|radio|stereo|tape|disc)\b/.test(
      t,
    );

  return (
    vintageGear.test(t) ||
    legacyBrands.test(t) ||
    howToTech.test(t) ||
    deviceSettings.test(t) ||
    scamSafety.test(t) ||
    mediaTech.test(t) ||
    whatWasTech
  );
}

/** Fast path: clearly off-topic — block without a classifier call. */
export function isLikelyOffTopic(text: string): boolean {
  if (isLikelyInScopeTechQuestion(text)) return false;

  const t = text.toLowerCase().trim();
  if (t.length < 3) return false;

  const sportsOnly =
    /\b(who won|final score|touchdown|home run|world cup|super bowl|nba finals|march madness|playoff bracket)\b/;
  const celebrity =
    /\b(celebrity gossip|kardashian|taylor swift album|hollywood drama|who is dating)\b/;
  const politics =
    /\b(election results|vote for president|congressional race|democrat vs republican|political party platform)\b/;
  const religion =
    /\b(bible verse meaning|church doctrine|religious debate|convert me to)\b/;
  const pureHomework =
    /\b(solve for x|find the derivative|integral of|what is the capital of|balance this equation)\b/;
  const medicalLegal =
    /\b(diagnose my|prescription dosage|should i sue|legal advice for my case|am i having a heart attack)\b/;
  const casualOnly =
    /^(hi|hello|hey|how are you|good morning|good afternoon|good evening|thank you|thanks|bye|goodbye)\s*[!.?]*$/i;

  return (
    sportsOnly.test(t) ||
    celebrity.test(t) ||
    politics.test(t) ||
    religion.test(t) ||
    pureHomework.test(t) ||
    medicalLegal.test(t) ||
    casualOnly.test(t)
  );
}

const GATE_SYSTEM_RELAXED = `You gate user messages for "TechTutor", which helps with technology — including modern devices AND vintage/legacy consumer electronics (VCRs, CRT TVs, old brands, tapes, remotes, camcorders, etc.). Many users are older adults asking about gear from the 1970s–2000s.

Reply IN (on topic) for:
- Any device, app, email, Wi‑Fi, scam/safety, photos, video calls, streaming, settings question
- Vintage electronics: brands, models, "what was Quasar" (VCR/TV brand), "what was Magnavox", hooking up a VCR, converting tapes, identifying old equipment
- "What was [name]" when it could reasonably be a tech company, product, or device (default to IN if unsure)

Reply OUT (off topic) only when clearly unrelated to technology, such as:
- Pure sports scores, celebrity gossip, politics, religion, medical/legal advice
- Homework or trivia with no device or electronics angle
- Casual chat with no tech or vintage-electronics connection

When unsure, reply IN.

Reply with exactly one token: OUT or IN. Nothing else.`;

const GATE_SYSTEM_STRICT = `You gate user messages for "TechTutor" (technology and vintage consumer electronics only).

Reply OUT only for messages clearly unrelated to technology — sports scores, celebrity gossip, politics, unrelated homework, casual chat with no device or electronics angle.

Reply IN for modern tech help, legacy devices (VCR, VHS, camcorder, CRT TV), old electronics brands (e.g. Quasar, RCA, Panasonic), and "what was…" questions about tech companies or products. When unsure, reply IN.

Reply with exactly one token: OUT or IN. Nothing else.`;

function writeSseContentChunks(res: Response, text: string): void {
  for (let i = 0; i < text.length; i += CHUNK_SIZE) {
    const part = text.slice(i, i + CHUNK_SIZE);
    res.write(`data: ${JSON.stringify({ content: part })}\n\n`);
  }
}

export function streamCannedAssistantReply(
  res: Response,
  text: string,
  followUps: string[] = [],
): void {
  writeSseContentChunks(res, text);
  res.write(`data: ${JSON.stringify({ done: true, followUps })}\n\n`);
  res.end();
}

export async function isObviousOffTopic(
  client: OpenAI,
  userText: string,
): Promise<boolean> {
  const mode = getOffTopicGateMode();
  if (mode === "off") return false;

  const trimmed = userText.trim();
  if (!trimmed) return false;

  if (isLikelyInScopeTechQuestion(trimmed)) return false;
  if (isLikelyOffTopic(trimmed)) return true;

  const model = process.env.OPENAI_OFFTOPIC_MODEL ?? "gpt-4o-mini";
  const system =
    mode === "strict" ? GATE_SYSTEM_STRICT : GATE_SYSTEM_RELAXED;

  try {
    const resp = await client.chat.completions.create({
      model,
      max_completion_tokens: 8,
      temperature: 0,
      messages: [
        { role: "system", content: system },
        { role: "user", content: trimmed.slice(0, 2000) },
      ],
    });
    const raw = resp.choices[0]?.message?.content?.trim().toUpperCase() ?? "IN";
    return raw.startsWith("OUT");
  } catch (err) {
    logger.warn({ err }, "Off-topic gate request failed; allowing message through");
    return false;
  }
}
