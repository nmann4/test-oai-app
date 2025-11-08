// useWidgetState.ts - Hook to manage widget state

import { useState, useCallback, useEffect } from "react";
import { useOpenAiGlobal } from "./useOpenAiGlobal";
import { WidgetState } from "../types";

export function useWidgetState(
  defaultState: WidgetState
): [WidgetState, (state: WidgetState) => void] {
  const widgetStateFromWindow = useOpenAiGlobal("widgetState");

  const [widgetState, setWidgetStateInternal] = useState<WidgetState>(() => {
    return widgetStateFromWindow || defaultState;
  });

  useEffect(() => {
    if (widgetStateFromWindow) {
      setWidgetStateInternal(widgetStateFromWindow);
    }
  }, [widgetStateFromWindow]);

  const setWidgetState = useCallback((newState: WidgetState) => {
    setWidgetStateInternal(newState);
    window.openai?.setWidgetState?.(newState);
  }, []);

  return [widgetState, setWidgetState];
}
