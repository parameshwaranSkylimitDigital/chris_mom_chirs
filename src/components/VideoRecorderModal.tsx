import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Square, SwitchCamera, Video, X } from "lucide-react";

interface VideoRecorderModalProps {
  open: boolean;
  maxSeconds?: number;
  onCapture: (file: File) => void;
  onClose: () => void;
  onFallbackInput?: () => void;
}

export function VideoRecorderModal({
  open,
  maxSeconds = 25,
  onCapture,
  onClose,
  onFallbackInput,
}: VideoRecorderModalProps) {
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [recording, setRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(maxSeconds);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopAll = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
    setSecondsLeft(maxSeconds);
  }, [maxSeconds]);

  useEffect(() => {
    if (!open) {
      stopAll();
      return;
    }

    let cancelled = false;
    async function startPreview() {
      stopAll();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        if (!cancelled) {
          onClose();
          onFallbackInput?.();
        }
      }
    }

    void startPreview();
    return () => {
      cancelled = true;
      stopAll();
    };
  }, [open, facingMode, stopAll, onClose, onFallbackInput]);

  function startRecording() {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      onClose();
      onFallbackInput?.();
      return;
    }

    chunksRef.current = [];
    const mimeCandidates = [
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";

    const recorder = mimeType
      ? new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 1_200_000,
        })
      : new MediaRecorder(stream);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    recorder.onstop = () => {
      const type = recorder.mimeType || "video/webm";
      const ext = type.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunksRef.current, { type });
      if (blob.size > 0) {
        const file = new File([blob], `moment-video-${Date.now()}.${ext}`, {
          type,
        });
        onCapture(file);
      }
      onClose();
    };

    recorderRef.current = recorder;
    recorder.start(250);
    setRecording(true);
    setSecondsLeft(maxSeconds);

    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (recorderRef.current?.state === "recording") {
            recorderRef.current.stop();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function stopRecording() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  }

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex flex-col bg-black"
    >
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-red-400" />
          <span className="text-sm font-semibold">
            {recording ? `Recording · 00:${String(secondsLeft).padStart(2, "0")}` : `Record Video (max ${maxSeconds}s)`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!recording && (
            <button
              type="button"
              onClick={() =>
                setFacingMode((m) =>
                  m === "environment" ? "user" : "environment"
                )
              }
              aria-label="Switch camera"
              className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
            >
              <SwitchCamera className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video recorder"
            className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex flex-col items-center gap-2 bg-black/80 py-5">
        <button
          type="button"
          onClick={recording ? stopRecording : startRecording}
          aria-label={recording ? "Stop recording" : "Start recording"}
          className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/15 transition active:scale-90"
        >
          {recording ? (
            <Square className="h-6 w-6 fill-red-500 text-red-500" />
          ) : (
            <span className="h-12 w-12 rounded-full bg-red-600" />
          )}
        </button>
        <span className="text-[11px] text-white/75">
          {recording ? "Tap to stop · auto-deletes after 24h" : "Tap to start recording"}
        </span>
      </div>
    </div>,
    document.body
  );
}
