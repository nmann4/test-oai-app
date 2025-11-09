// useToolOutput.ts - Hook to access tool output from window.openai

import { useOpenAiGlobal } from "./useOpenAiGlobal";
import { ToolOutput } from "../types";

export function useToolOutput(): ToolOutput | null {
  // ChatGPT sets window.openai.toolOutput to the structuredContent from the tool response
  const toolOutput = useOpenAiGlobal("toolOutput");

  if (!toolOutput) {
    return null;
  }

  // toolOutput should already be the parsed ToolOutput object from structuredContent
  return toolOutput as ToolOutput;
}
