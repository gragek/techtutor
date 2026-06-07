const PREFIX = "techtutor-step-done-";

export function readStepDone(storageKey: string, index: number): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(`${PREFIX}${storageKey}`);
    if (!raw) return false;
    const set = JSON.parse(raw) as number[];
    return Array.isArray(set) && set.includes(index);
  } catch {
    return false;
  }
}

export function writeStepDone(storageKey: string, index: number, done: boolean): number[] {
  if (typeof window === "undefined") return [];
  const key = `${PREFIX}${storageKey}`;
  try {
    const raw = localStorage.getItem(key);
    let indices: number[] = raw ? (JSON.parse(raw) as number[]) : [];
    if (!Array.isArray(indices)) indices = [];
    if (done) {
      if (!indices.includes(index)) indices = [...indices, index].sort((a, b) => a - b);
    } else {
      indices = indices.filter((i) => i !== index);
    }
    localStorage.setItem(key, JSON.stringify(indices));
    return indices;
  } catch {
    return [];
  }
}

export function readAllStepDone(storageKey: string, stepCount: number): boolean[] {
  return Array.from({ length: stepCount }, (_, i) => readStepDone(storageKey, i));
}
