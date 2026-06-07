import { ShieldAlert } from "lucide-react";
import { Link } from "wouter";
import { detectScamConcern } from "@/lib/scam-detection";

type ScamSafetyBannerProps = {
  text: string;
};

export function ScamSafetyBanner({ text }: ScamSafetyBannerProps) {
  if (!detectScamConcern(text)) return null;

  return (
    <div
      role="note"
      className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-base text-foreground flex gap-3"
    >
      <ShieldAlert className="w-6 h-6 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" aria-hidden />
      <div className="space-y-1">
        <p className="font-medium">Take your time — scams often sound urgent</p>
        <p className="text-muted-foreground leading-relaxed">
          TechTutor will never ask for passwords, gift cards, or remote access to your computer. If
          someone pressured you to pay or install software, pause and talk to someone you trust.{" "}
          <Link href="/safety" className="text-primary underline font-medium">
            Read safety tips
          </Link>
        </p>
      </div>
    </div>
  );
}
