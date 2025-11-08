// useOpenAiGlobal.ts - Hook to access window.openai globals

import { useState, useEffect } from "react";

type OpenAiGlobals = {
  toolOutput: any;
  toolInput: any;
  widgetState: any;
  theme: "light" | "dark";
};

export function useOpenAiGlobal<K extends keyof OpenAiGlobals>(
  key: K
): OpenAiGlobals[K] {
  const [value, setValue] = useState(() => window.openai?.[key]);

  useEffect(() => {
    const handleSetGlobals = (event: CustomEvent) => {
      const newValue = event.detail.globals[key];
      if (newValue !== undefined) {
        setValue(newValue);
      }
    };

    window.addEventListener("openai:set_globals", handleSetGlobals as any);

    return () => {
      window.removeEventListener("openai:set_globals", handleSetGlobals as any);
    };
  }, [key]);

  return value;
}
