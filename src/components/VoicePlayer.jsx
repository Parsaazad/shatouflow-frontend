import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, SkipBack, SkipForward, Download, FileText, Loader2 } from "lucide-react";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const toFa = (n) => Number(n).toLocaleString("fa-IR");

const formatTime = (s) => {
  if (!s || isNaN(s)) return "۰:۰۰";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const faSec = sec < 10 ? "۰" + toFa(sec) : toFa(sec);
  return `${toFa(m)}:${faSec}`;
};

export default function VoicePlayer({ src, transcript, senderName, createdAt, compact }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;

    // Safari: set src explicitly and load
    audio.src = src;
    audio.load();

    const onLoadedMetadata = () => { setDuration(audio.duration); setLoading(false); };
    const onError = () => { setLoading(false); };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onEnded = () => { setPlaying(false); setCurrentTime(0); audio.currentTime = 0; };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
    };
  }, [src]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        // Safari requires a user gesture and sometimes needs load() before play
        audio.load();
        audio.play().catch(() => {});
      });
    }
  };

  const seekToPosition = (clientX, element) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = element.getBoundingClientRect();
    const pctFromRight = (rect.right - clientX) / rect.width;
    const time = Math.max(0, Math.min(1, pctFromRight)) * audio.duration;
    audio.currentTime = time;
    setCurrentTime(time);
  };

  const seek = (e) => seekToPosition(e.clientX, e.currentTarget);

  const handleTouchSeek = (e) => {
    if (e.touches && e.touches.length > 0) {
      seekToPosition(e.touches[0].clientX, e.currentTarget);
    }
  };

  const skip = (seconds) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + seconds));
  };

  const changeSpeed = () => {
    const idx = SPEEDS.indexOf(playbackRate);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setPlaybackRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="bg-gradient-to-l from-brand-blue-50/60 to-white rounded-2xl border border-border/60 p-3 shadow-sm">
      <audio ref={audioRef} preload="auto" playsInline />

      {(senderName || createdAt) && (
        <div className="flex items-center justify-between mb-2">
          {senderName && (
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-orange" /> {senderName}
            </span>
          )}
          {createdAt && (
            <span className="text-[10px] text-muted-foreground" dir="auto">
              {new Date(createdAt).toLocaleDateString("fa-IR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          onClick={togglePlay}
          disabled={loading}
          className="shrink-0 w-11 h-11 rounded-full bg-brand-orange text-white flex items-center justify-center btn-press disabled:opacity-50 shadow-md shadow-brand-orange/20 touch-target"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 mr-0.5" />}
        </button>

        {!compact && (
          <>
            <button onClick={() => skip(-10)} className="shrink-0 w-9 h-9 rounded-full bg-muted text-muted-foreground flex items-center justify-center btn-press hover:bg-muted/70 touch-target" title="۱۰ ثانیه عقب">
              <SkipForward className="w-4 h-4" />
            </button>
            <button onClick={() => skip(10)} className="shrink-0 w-9 h-9 rounded-full bg-muted text-muted-foreground flex items-center justify-center btn-press hover:bg-muted/70 touch-target" title="۱۰ ثانیه جلو">
              <SkipBack className="w-4 h-4" />
            </button>
          </>
        )}

        <div className="flex-1 min-w-0">
          <div
            onClick={seek}
            onTouchStart={handleTouchSeek}
            onTouchMove={handleTouchSeek}
            className="relative h-2 bg-muted rounded-full cursor-pointer group touch-target"
            style={{ minHeight: "12px" }}
          >
            <div className="absolute top-0 h-full bg-brand-orange rounded-full pointer-events-none" style={{ right: 0, width: `${progress}%` }} />
            <div className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-card text-card-foreground border-2 border-brand-orange rounded-full shadow transition-transform group-hover:scale-125 pointer-events-none" style={{ right: `calc(${progress}% - 8px)` }} />
          </div>
          <div className="flex justify-between mt-1 text-[10px] text-muted-foreground font-mono">
            <span dir="auto">{formatTime(currentTime)}</span>
            <span dir="auto">{formatTime(duration)}</span>
          </div>
        </div>

        <button onClick={changeSpeed} className="shrink-0 px-2.5 py-1.5 rounded-lg bg-muted text-muted-foreground text-xs font-bold btn-press hover:bg-muted/70 min-w-[2.5rem] touch-target flex items-center justify-center" title="سرعت پخش">
          {playbackRate === 1 ? "۱×" : toFa(playbackRate) + "×"}
        </button>

        {!compact && (
          <a href={src} download className="shrink-0 w-9 h-9 rounded-full bg-muted text-muted-foreground flex items-center justify-center btn-press hover:bg-muted/70 touch-target" title="دانلود">
            <Download className="w-4 h-4" />
          </a>
        )}
      </div>

      {transcript && (
        <div className="mt-2">
          <button onClick={() => setShowTranscript(!showTranscript)} className="flex items-center gap-1 text-xs text-brand-blue btn-press">
            <FileText className="w-3.5 h-3.5" />
            {showTranscript ? "پنهان کردن متن" : "نمایش متن"}
          </button>
          {showTranscript && (
            <p className="mt-1.5 text-sm text-foreground bg-muted/40 rounded-xl p-2.5 leading-relaxed fade-in">{transcript}</p>
          )}
        </div>
      )}
    </div>
  );
}