"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, Square } from "lucide-react";

// Local replacement for react-audio-voice-recorder and react-audio-visualize.
// Both bundle React 18's JSX runtime and crash on import under React 19.

export interface VoiceRecorderControls {
  startRecording: () => Promise<void>;
  /** Stops recording and passes the audio to `onRecordingComplete`. */
  stopRecording: () => void;
  togglePauseResume: () => void;
  isRecording: boolean;
  isPaused: boolean;
  /** Seconds recorded so far, excluding time spent paused. */
  recordingTime: number;
  mediaRecorder: MediaRecorder | null;
}

const releaseMicrophone = (stream: MediaStream) =>
  stream.getTracks().forEach((track) => track.stop());

export function useVoiceRecorder(
  onRecordingComplete: (blob: Blob) => void,
): VoiceRecorderControls {
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(
    null,
  );
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const activeRecorderRef = useRef<MediaRecorder | null>(null);
  const isStartingRef = useRef(false);
  const isMountedRef = useRef(false);
  const onCompleteRef = useRef(onRecordingComplete);

  useEffect(() => {
    onCompleteRef.current = onRecordingComplete;
  });

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (activeRecorderRef.current) {
        releaseMicrophone(activeRecorderRef.current.stream);
        activeRecorderRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mediaRecorder || isPaused) return;
    const intervalId = setInterval(
      () => setRecordingTime((seconds) => seconds + 1),
      1000,
    );
    return () => clearInterval(intervalId);
  }, [mediaRecorder, isPaused]);

  const startRecording = async () => {
    if (isStartingRef.current || activeRecorderRef.current) return;
    isStartingRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // The user may have left the page while the permission prompt was open.
      if (!isMountedRef.current) {
        releaseMicrophone(stream);
        return;
      }
      const recorder = new MediaRecorder(stream);
      recorder.addEventListener("dataavailable", (event) => {
        releaseMicrophone(stream);
        if (isMountedRef.current) onCompleteRef.current(event.data);
      });
      recorder.start();
      activeRecorderRef.current = recorder;
      setRecordingTime(0);
      setIsPaused(false);
      setMediaRecorder(recorder);
    } catch (error) {
      console.error("Could not start recording:", error);
    } finally {
      isStartingRef.current = false;
    }
  };

  const stopRecording = () => {
    const recorder = activeRecorderRef.current;
    if (!recorder) return;
    activeRecorderRef.current = null;
    if (recorder.state !== "inactive") recorder.stop();
    setMediaRecorder(null);
    setIsPaused(false);
    setRecordingTime(0);
  };

  const togglePauseResume = () => {
    const recorder = activeRecorderRef.current;
    if (!recorder) return;
    if (recorder.state === "paused") {
      recorder.resume();
      setIsPaused(false);
    } else if (recorder.state === "recording") {
      recorder.pause();
      setIsPaused(true);
    }
  };

  return {
    startRecording,
    stopRecording,
    togglePauseResume,
    isRecording: mediaRecorder !== null,
    isPaused,
    recordingTime,
    mediaRecorder,
  };
}

const iconButtonClass =
  "flex items-center justify-center rounded-lg text-black transition-colors hover:bg-gray-100";

export function VoiceRecorder({
  controls,
}: {
  controls: VoiceRecorderControls;
}) {
  const { isRecording, isPaused, recordingTime } = controls;

  if (!isRecording) {
    return (
      <button
        type="button"
        onClick={controls.startRecording}
        aria-label="Start recording"
        title="Start recording"
        className={`${iconButtonClass} h-10 w-10`}
      >
        <Mic className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="flex items-center">
      <span className="ml-2.5 text-sm leading-none text-black">
        {Math.floor(recordingTime / 60)}:
        {String(recordingTime % 60).padStart(2, "0")}
      </span>
      <button
        type="button"
        onClick={controls.togglePauseResume}
        aria-label={isPaused ? "Resume recording" : "Pause recording"}
        title={isPaused ? "Resume recording" : "Pause recording"}
        className={`${iconButtonClass} h-8 w-8`}
      >
        {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
      <button
        type="button"
        onClick={controls.stopRecording}
        aria-label="Stop and send recording"
        title="Stop and send recording"
        className={`${iconButtonClass} h-8 w-8`}
      >
        <Square className="h-4 w-4 fill-current" />
      </button>
    </div>
  );
}

const WAVEFORM_WIDTH = 600;
const WAVEFORM_HEIGHT = 24;
const BAR_WIDTH = 4;
const BAR_GAP = 2;
const BAR_COUNT = WAVEFORM_WIDTH / (BAR_WIDTH + BAR_GAP);

export function LiveWaveform({
  mediaRecorder,
}: {
  mediaRecorder: MediaRecorder;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    analyser.minDecibels = -80;
    analyser.maxDecibels = -20;
    analyser.smoothingTimeConstant = 0.8;
    const source = audioContext.createMediaStreamSource(mediaRecorder.stream);
    source.connect(analyser);

    const levels = new Uint8Array(analyser.frequencyBinCount);
    const levelsPerBar = Math.floor(levels.length / BAR_COUNT);
    let frameId = 0;

    const draw = () => {
      frameId = requestAnimationFrame(draw);
      const context = canvasRef.current?.getContext("2d");
      // While paused, leave the last frame on screen.
      if (!context || mediaRecorder.state !== "recording") return;

      analyser.getByteFrequencyData(levels);
      context.clearRect(0, 0, WAVEFORM_WIDTH, WAVEFORM_HEIGHT);
      context.fillStyle = "rgb(99, 102, 241)";
      for (let bar = 0; bar < BAR_COUNT; bar++) {
        let total = 0;
        for (let i = 0; i < levelsPerBar; i++) {
          total += levels[bar * levelsPerBar + i];
        }
        const height = total / levelsPerBar || 1;
        context.beginPath();
        context.roundRect(
          bar * (BAR_WIDTH + BAR_GAP),
          (WAVEFORM_HEIGHT - height) / 2,
          BAR_WIDTH,
          height,
          50,
        );
        context.fill();
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(frameId);
      source.disconnect();
      void audioContext.close();
    };
  }, [mediaRecorder]);

  return (
    <canvas ref={canvasRef} width={WAVEFORM_WIDTH} height={WAVEFORM_HEIGHT} />
  );
}
