"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ReactNode } from "react";
import { MEDIA_LIMITS, processImage, revokeAsset } from "../utils/media";
import type { MediaAsset, MediaKind } from "../types";
import { allAssets, initialState, reducer } from "./reducer";
import type { SimulatorAction, SimulatorState } from "./reducer";

interface Api {
  state: SimulatorState;
  dispatch: (action: SimulatorAction) => void;
  /** Messages d'erreur des imports d'images (jamais perdus silencieusement). */
  mediaErrors: string[];
  mediaBusy: boolean;
  clearMediaErrors: () => void;
  setSingle: (kind: "logo" | "hero", file: File) => Promise<void>;
  removeSingle: (kind: "logo" | "hero") => void;
  addExtras: (files: File[]) => Promise<void>;
  replaceExtra: (id: string, file: File) => Promise<void>;
  removeExtra: (id: string) => void;
  reset: () => void;
}

const Ctx = createContext<Api | null>(null);

export function useSimulator(): Api {
  const api = useContext(Ctx);
  if (!api) throw new Error("useSimulator doit être utilisé dans <SimulatorProvider>.");
  return api;
}

export function SimulatorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState());
  const [mediaErrors, setMediaErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(0);

  // Le dernier état est lu au démontage pour libérer les Object URLs.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });
  useEffect(() => () => allAssets(latest.current.media).forEach(revokeAsset), []);

  const track = useCallback(async <T,>(job: Promise<T>): Promise<T> => {
    setBusy((n) => n + 1);
    try {
      return await job;
    } finally {
      setBusy((n) => n - 1);
    }
  }, []);

  const load = useCallback(
    async (file: File, kind: MediaKind): Promise<MediaAsset | null> => {
      const result = await track(processImage(file, kind));
      if (!result.ok) {
        setMediaErrors((e) => [...e.filter((m) => m !== result.message), result.message].slice(-4));
        return null;
      }
      return result.asset;
    },
    [track],
  );

  const setSingle = useCallback(
    async (kind: "logo" | "hero", file: File) => {
      const asset = await load(file, kind);
      if (!asset) return;
      revokeAsset(latest.current.media[kind]);
      dispatch({ type: kind === "logo" ? "setLogo" : "setHero", asset });
    },
    [load],
  );

  const removeSingle = useCallback((kind: "logo" | "hero") => {
    revokeAsset(latest.current.media[kind]);
    dispatch({ type: kind === "logo" ? "setLogo" : "setHero", asset: null });
  }, []);

  const addExtras = useCallback(
    async (files: File[]) => {
      const room = MEDIA_LIMITS.maxExtras - latest.current.media.extras.length;
      if (room <= 0) {
        setMediaErrors((e) => [...e, `Vous pouvez ajouter ${MEDIA_LIMITS.maxExtras} photographies complémentaires au maximum.`].slice(-4));
        return;
      }
      if (files.length > room) {
        setMediaErrors((e) => [...e, `Seules ${room} photographie(s) de plus peuvent être ajoutées : les autres ont été ignorées.`].slice(-4));
      }
      for (const file of files.slice(0, room)) {
        const asset = await load(file, "extra");
        if (!asset) continue;
        if (latest.current.media.extras.length >= MEDIA_LIMITS.maxExtras) {
          revokeAsset(asset);
          break;
        }
        dispatch({ type: "addExtra", asset });
      }
    },
    [load],
  );

  const replaceExtra = useCallback(
    async (id: string, file: File) => {
      const asset = await load(file, "extra");
      if (!asset) return;
      const old = latest.current.media.extras.find((m) => m.id === id);
      if (!old) {
        revokeAsset(asset);
        return;
      }
      revokeAsset(old);
      dispatch({ type: "replaceExtra", id, asset });
    },
    [load],
  );

  const removeExtra = useCallback((id: string) => {
    revokeAsset(latest.current.media.extras.find((m) => m.id === id));
    dispatch({ type: "removeExtra", id });
  }, []);

  const reset = useCallback(() => {
    allAssets(latest.current.media).forEach(revokeAsset);
    setMediaErrors([]);
    dispatch({ type: "reset" });
  }, []);

  const api = useMemo<Api>(
    () => ({
      state,
      dispatch,
      mediaErrors,
      mediaBusy: busy > 0,
      clearMediaErrors: () => setMediaErrors([]),
      setSingle,
      removeSingle,
      addExtras,
      replaceExtra,
      removeExtra,
      reset,
    }),
    [state, mediaErrors, busy, setSingle, removeSingle, addExtras, replaceExtra, removeExtra, reset],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
