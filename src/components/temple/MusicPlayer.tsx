"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX, Music, Sparkles, GripVertical } from "lucide-react";

const PRIMARY_AUDIO_SRC = "/assets/ya-devi-sarvabhuteshu.mp3";
const FALLBACK_AUDIO_SRC = "/assets/Ya%20Devi%20Sarvabhuteshu%20by%20Om%20Voices%20.mp3.mpeg";
const POS_STORAGE_KEY = "mahalaxmi_music_player_pos";
const VIEWPORT_MARGIN = 12;

export function MusicPlayer() {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname?.startsWith("/admin/");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const suppressClickRef = useRef(false);
  const latestPosRef = useRef<{ x: number; y: number } | null>(null);

  const clampPosition = useCallback((x: number, y: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const width = rect?.width || 270;
    const height = rect?.height || 58;
    const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
    const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);
    return {
      x: Math.min(Math.max(VIEWPORT_MARGIN, x), maxX),
      y: Math.min(Math.max(VIEWPORT_MARGIN, y), maxY),
    };
  }, []);

  // Audio playback lifecycle (disabled completely on admin routes)
  useEffect(() => {
    const audio = audioRef.current;

    if (isAdminRoute) {
      if (audio && !audio.paused) {
        audio.pause();
      }
      setIsPlaying(false);
      return;
    }

    if (!audio) return;

    audio.volume = 0.75;
    audio.loop = true;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("playing", handlePlay);
    audio.addEventListener("pause", handlePause);

    const triggerEvents = [
      "click",
      "pointerdown",
      "touchstart",
      "touchend",
      "scroll",
      "wheel",
      "keydown",
    ];
    let listenersAttached = false;

    const cleanupUnlockListeners = () => {
      if (!listenersAttached) return;
      listenersAttached = false;
      triggerEvents.forEach((evt) => {
        window.removeEventListener(evt, unlockOnInteraction);
      });
    };

    const unlockOnInteraction = () => {
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current
          .play()
          .then(() => {
            setIsPlaying(true);
            cleanupUnlockListeners();
          })
          .catch(() => {});
      }
    };

    // Respect explicit pause preference
    const explicitlyPaused =
      typeof window !== "undefined" &&
      localStorage.getItem("mahalaxmi_music_disabled") === "true";

    if (!explicitlyPaused) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {
            listenersAttached = true;
            triggerEvents.forEach((evt) => {
              window.addEventListener(evt, unlockOnInteraction, {
                once: true,
                passive: true,
              });
            });
          });
      }
    }

    return () => {
      cleanupUnlockListeners();
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("playing", handlePlay);
      audio.removeEventListener("pause", handlePause);
    };
  }, [isAdminRoute]);

  // Restore saved drag position & clamp on viewport resize
  useEffect(() => {
    if (isAdminRoute || typeof window === "undefined") return;

    const restoreSavedPosition = () => {
      try {
        const raw = sessionStorage.getItem(POS_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
          const clamped = clampPosition(parsed.x, parsed.y);
          latestPosRef.current = clamped;
          setPosition(clamped);
        }
      } catch {
        // ignore invalid storage
      }
    };

    const rafId = window.requestAnimationFrame(restoreSavedPosition);

    const handleResize = () => {
      if (!latestPosRef.current) return;
      const clamped = clampPosition(latestPosRef.current.x, latestPosRef.current.y);
      latestPosRef.current = clamped;
      setPosition(clamped);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [isAdminRoute, clampPosition]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = containerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const startPointerX = e.clientX;
    const startPointerY = e.clientY;
    const originX = rect.left;
    const originY = rect.top;
    let moved = false;

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startPointerX;
      const dy = ev.clientY - startPointerY;

      if (!moved && Math.hypot(dx, dy) > 5) {
        moved = true;
        setIsDragging(true);
      }

      if (moved) {
        const next = clampPosition(originX + dx, originY + dy);
        latestPosRef.current = next;
        setPosition(next);
      }
    };

    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      if (moved) {
        suppressClickRef.current = true;
        if (latestPosRef.current) {
          try {
            sessionStorage.setItem(POS_STORAGE_KEY, JSON.stringify(latestPosRef.current));
          } catch {
            // ignore storage errors
          }
        }
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 50);
      }
      setIsDragging(false);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  const togglePlayback = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        localStorage.removeItem("mahalaxmi_music_disabled");
      } catch {}
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.warn("Audio playback error:", err);
        });
    } else {
      try {
        localStorage.setItem("mahalaxmi_music_disabled", "true");
      } catch {}
      audio.pause();
      setIsPlaying(false);
    }
  };

  if (isAdminRoute) {
    return null;
  }

  return (
    <>
      <audio ref={audioRef} autoPlay playsInline loop preload="auto">
        <source src={PRIMARY_AUDIO_SRC} type="audio/mpeg" />
        <source src={FALLBACK_AUDIO_SRC} type="audio/mpeg" />
      </audio>

      {/* Draggable Floating Music Control Pill */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : undefined
        }
        className={`fixed z-40 flex items-center select-none touch-none ${
          position ? "" : "bottom-5 right-5 sm:bottom-6 sm:right-6"
        } ${isDragging ? "cursor-grabbing scale-[1.03] transition-transform duration-75" : "cursor-grab"}`}
        title="Drag to move anywhere • Click to play or pause chants"
      >
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? "Pause temple chants" : "Play temple chants"}
          className={`group relative flex items-center gap-2.5 sm:gap-3 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-full border transition-all duration-300 shadow-xl ${
            isDragging ? "cursor-grabbing ring-2 ring-amber-400/70" : "cursor-pointer"
          } ${
            isPlaying
              ? "bg-gradient-to-r from-[#2B0812] via-[#1A040A] to-[#2B0812] border-amber-400/60 shadow-[0_10px_25px_-5px_rgba(180,83,9,0.4)] text-amber-200"
              : `bg-stone-900/95 hover:bg-stone-900 border-amber-500/50 text-stone-200 shadow-2xl ${
                  isDragging ? "" : "animate-bounce-subtle"
                }`
          }`}
        >
          {/* Animated Glowing Ring */}
          <span
            aria-hidden
            className={`absolute -inset-0.5 rounded-full blur-xs pointer-events-none transition-opacity duration-300 ${
              isPlaying
                ? "bg-gradient-to-r from-amber-400/40 via-yellow-400/20 to-amber-500/40 animate-pulse opacity-100"
                : "bg-amber-400/30 opacity-75"
            }`}
          />

          {/* Drag Grip Handle Indicator */}
          <GripVertical
            aria-hidden
            className="relative z-10 size-3.5 text-amber-300/60 group-hover:text-amber-200 transition-colors shrink-0 -mr-1"
          />

          {/* Icon / Sound Visualizer Bars */}
          <div className="relative z-10 flex items-center justify-center size-7 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 shrink-0">
            {isPlaying ? (
              <div className="flex items-end gap-0.5 h-3.5 px-0.5">
                <span className="w-0.5 bg-amber-300 rounded-full animate-[bounce_0.8s_infinite] h-2.5" />
                <span className="w-0.5 bg-amber-400 rounded-full animate-[bounce_1.1s_infinite_0.2s] h-3.5" />
                <span className="w-0.5 bg-amber-200 rounded-full animate-[bounce_0.7s_infinite_0.4s] h-2" />
                <span className="w-0.5 bg-amber-300 rounded-full animate-[bounce_0.9s_infinite_0.1s] h-3" />
              </div>
            ) : (
              <VolumeX className="size-4 text-amber-300" />
            )}
          </div>

          {/* Track Details */}
          <div className="relative z-10 flex flex-col text-left pr-1">
            <span className="text-[11px] sm:text-xs font-serif font-bold tracking-wide text-amber-100 flex items-center gap-1">
              <span>Ya Devi Sarvabhuteshu</span>
              {isPlaying && <Sparkles className="size-2.5 text-amber-400 shrink-0" />}
            </span>
            <span className="text-[9px] font-medium text-amber-300/80 tracking-wider uppercase">
              {isPlaying ? "Divine Chants Playing" : "Tap to Play Chants"}
            </span>
          </div>

          {/* Quick Mute/Unmute Indicator */}
          <div className="relative z-10 pl-1 border-l border-amber-400/20">
            {isPlaying ? (
              <Volume2 className="size-4 text-amber-300 hover:scale-110 transition-transform" />
            ) : (
              <Music className="size-4 text-amber-300 group-hover:scale-110 transition-transform" />
            )}
          </div>
        </button>
      </div>
    </>
  );
}
