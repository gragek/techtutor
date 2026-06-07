export type ParsedSteps = {
  preamble: string;
  steps: string[];
  epilogue: string;
};

const STEP_LINE = /^\s*\d+[.)]\s+(.+)$/;

/** Detect a run of numbered lines (e.g. "1. Open Settings") in assistant markdown. */
export function parseNumberedSteps(markdown: string): ParsedSteps | null {
  const lines = markdown.split("\n");
  const steps: string[] = [];
  let start = -1;
  let end = -1;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(STEP_LINE);
    if (m) {
      if (start === -1) start = i;
      end = i;
      steps.push(m[1].replace(/\*\*/g, "").replace(/\[([^\]]+)]\([^)]*\)/g, "$1").trim());
    } else if (start !== -1 && lines[i].trim() !== "") {
      break;
    }
  }

  if (steps.length < 2) return null;

  return {
    preamble: lines.slice(0, start).join("\n").trim(),
    steps,
    epilogue: lines.slice(end + 1).join("\n").trim(),
  };
}
