import { useEffect, useRef, type MutableRefObject } from "react";
import type { Chapter, HudState, LevelDef, LevelResult, Settings } from "../types";
import { SadeemEngine, type GameControl, type GameEventName } from "./engine";

export interface EngineBridge {
  setControl: (control: GameControl, pressed: boolean) => void;
  restart: () => void;
  clear: () => void;
}

interface GameCanvasProps {
  chapter: Chapter;
  level: LevelDef;
  settings: Settings;
  initialCheckpoint: number;
  paused: boolean;
  bridgeRef: MutableRefObject<EngineBridge | null>;
  onHud: (hud: HudState) => void;
  onEvent: (event: GameEventName, data?: Record<string, number>) => void;
  onComplete: (result: LevelResult) => void;
}

export function GameCanvas({
  chapter,
  level,
  settings,
  initialCheckpoint,
  paused,
  bridgeRef,
  onHud,
  onEvent,
  onComplete,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SadeemEngine | null>(null);
  const callbacks = useRef({ onHud, onEvent, onComplete });
  callbacks.current = { onHud, onEvent, onComplete };
  const checkpointRef = useRef(initialCheckpoint);
  const startRef = useRef(`${chapter.number}-${level.id}-${initialCheckpoint}`);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SadeemEngine(
      canvas,
      chapter,
      level,
      settings,
      {
        onHud: (hud) => callbacks.current.onHud(hud),
        onEvent: (event, data) => callbacks.current.onEvent(event, data),
        onComplete: (result) => callbacks.current.onComplete(result),
      },
      checkpointRef.current
    );
    engineRef.current = engine;
    bridgeRef.current = {
      setControl: (control, pressed) => engine.setControl(control, pressed),
      restart: () => engine.restartFromCheckpoint(),
      clear: () => engine.clearControls(),
    };
    engine.pause(paused);
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
      if (bridgeRef.current) bridgeRef.current = null;
    };
    // This component is keyed by passage in GameShell. Recreating on chapter/level
    // changes is intentional; checkpoint changes must not rebuild a running world.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startRef.current]);

  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    engineRef.current?.pause(paused);
  }, [paused]);

  return <canvas ref={canvasRef} className="game-canvas" aria-label="Sadeem playable passage" />;
}
