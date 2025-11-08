// useToolOutput.ts - Hook to access tool output from window.openai

import { useOpenAiGlobal } from "./useOpenAiGlobal";
import { ToolOutput } from "../types";

export function useToolOutput(): ToolOutput | null {
  return useOpenAiGlobal("toolOutput");
}
