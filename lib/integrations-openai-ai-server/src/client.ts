import OpenAI from "openai";
import { getOpenAIClientOptions } from "./openai-config";

export const openai = new OpenAI(getOpenAIClientOptions());
