import { PDFParse } from "pdf-parse";

export async function extractPdfTextFromBase64(
  base64: string,
  maxChars: number,
): Promise<string> {
  const clean = base64.replace(/\s/g, "");
  const buf = Buffer.from(clean, "base64");
  const parser = new PDFParse({ data: buf });
  try {
    const textResult = await parser.getText();
    return textResult.text.replace(/\s+/g, " ").trim().slice(0, maxChars);
  } finally {
    await parser.destroy();
  }
}
