import { useState, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";

function createRecorder(stream) {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4;codecs=mp4a.40.2",
    "audio/mp4;codecs=opus",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/mpeg",
  ];
  if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported) {
    for (const m of candidates) {
      try {
        return { recorder: new MediaRecorder(stream, { mimeType: m }), mime: m };
      } catch { /* try next */ }
    }
  }
  // Fallback: let the browser pick its own format
  try {
    return { recorder: new MediaRecorder(stream), mime: "" };
  } catch {
    return { recorder: null, mime: "" };
  }
}

function getMediaDevices() {
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    return navigator.mediaDevices;
  }
  // Legacy fallback for very old browsers
  const legacy = navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mozGetUserMedia;
  if (legacy) {
    return {
      getUserMedia: (constraints) =>
        new Promise((resolve, reject) => legacy.call(navigator, constraints, resolve, reject)),
    };
  }
  return null;
}

function mimeToExt(mime) {
  if (mime.includes("mp4")) return "m4a";
  if (mime.includes("mpeg")) return "mp3";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}

export function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState("");
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);
  const recordingRef = useRef(false);
  const mimeRef = useRef("");
  const streamRef = useRef(null);

  const cleanup = useCallback(() => {
    clearInterval(timerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => {
        try { t.stop(); } catch {}
      });
      streamRef.current = null;
    }
    recordingRef.current = false;
    setRecording(false);
    setRecordingTime(0);
  }, []);

  const startRecording = useCallback(async () => {
    setError("");

    // 1. Secure context (HTTPS or localhost) is required for getUserMedia
    if (!window.isSecureContext) {
      setError("ضبط صدا فقط در ارتباط امن (HTTPS) امکان‌پذیر است");
      throw new Error(" insecure context");
    }

    const mediaDevices = getMediaDevices();
    if (!mediaDevices) {
      setError("مرورگر شما از ضبط صدا پشتیبانی نمی‌کند. لطفاً از مرورگر جدیدتری استفاده کنید.");
      throw new Error("getUserMedia not available");
    }

    // 2. Check permission state proactively (if Permissions API is available)
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const perm = await navigator.permissions.query({ name: "microphone" });
        if (perm.state === "denied") {
          setError("دسترسی به میکروفون مسدود شده است. لطفاً در تنظیمات مرورگر اجازه دسترسی به میکروفون را فعال کنید و صفحه را بازنشانی کنید.");
          throw new Error("microphone permission denied");
        }
      }
    } catch (permErr) {
      // Permissions API not available — continue and let getUserMedia handle it
    }

    // 3. Request mic — try with constraints first, then fallback to plain audio:true
    let stream;
    const tryConstraints = [
      { audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } },
      { audio: { echoCancellation: true, noiseSuppression: true } },
      { audio: true },
    ];

    for (let i = 0; i < tryConstraints.length; i++) {
      try {
        stream = await mediaDevices.getUserMedia(tryConstraints[i]);
        break;
      } catch (e) {
        if (e.name === "NotAllowedError" || e.name === "SecurityError") {
          setError("دسترسی به میکروفون رد شد. لطفاً روی آیکون قفل کنار آدرس بزنید و دسترسی میکروفون را اجازه دهید، سپس صفحه را بازنشانی کنید.");
          throw e;
        }
        if (e.name === "NotFoundError" || e.name === "OverconstrainedError") {
          if (i < tryConstraints.length - 1) continue; // try next constraint
          setError("هیچ میکروفونی روی دستگاه یافت نشد");
          throw e;
        }
        if (e.name === "NotReadableError" || e.name === "AbortError") {
          setError("میکروفون توسط برنامه دیگری در حال استفاده است. لطفاً آن برنامه را ببندید و دوباره تلاش کنید.");
          throw e;
        }
        if (i < tryConstraints.length - 1) continue; // try next constraint for unknown errors
        setError("دسترسی به میکروفون امکان‌پذیر نیست. لطفاً مجدداً تلاش کنید.");
        throw e;
      }
    }

    if (!stream) {
      setError("دسترسی به میکروفون امکان‌پذیر نیست");
      throw new Error("no stream");
    }

    streamRef.current = stream;
    const { recorder, mime } = createRecorder(stream);
    if (!recorder) {
      setError("مرورگر شما از ضبط صدا پشتیبانی نمی‌کند. لطفاً مرورگر را به‌روزرسانی کنید.");
      stream.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      throw new Error("MediaRecorder not available");
    }
    mimeRef.current = mime;
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    // timeslice ensures ondataavailable fires on iOS Safari
    try {
      recorder.start(100);
    } catch {
      try { recorder.start(); } catch (e2) {
        setError("خطا در شروع ضبط");
        stream.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        throw e2;
      }
    }
    mediaRecorderRef.current = recorder;
    startTimeRef.current = Date.now();
    setRecordingTime(0);
    timerRef.current = setInterval(() => {
      setRecordingTime(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    recordingRef.current = true;
    setRecording(true);
  }, []);

  const stopAndProcess = useCallback(() => {
    return new Promise((resolve, reject) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || !recordingRef.current) { resolve(null); return; }

      let resolved = false;
      const timeoutId = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          cleanup();
          setError("خطا در پردازش صوت — دوباره تلاش کنید");
          resolve(null);
        }
      }, 30000);

      recorder.onstop = async () => {
        if (resolved) return;
        const mime = mimeRef.current || "audio/webm";
        const ext = mimeToExt(mime);
        const blob = new Blob(chunksRef.current, { type: mime });
        cleanup();

        if (blob.size === 0) {
          resolved = true;
          clearTimeout(timeoutId);
          setError("فایل صوتی خالی است — دوباره ضبط کنید");
          resolve(null);
          return;
        }
        setTranscribing(true);
        try {
          const file = new File([blob], `voice.${ext}`, { type: mime });
          let file_url = "";
          try {
            const uploaded = await base44.integrations.Core.UploadFile({ file });
            file_url = uploaded?.file_url || "";
          } catch (ue) {
            console.error("Upload failed:", ue);
          }
          let transcript = "";
          try {
            const b64 = await new Promise((res, rej) => {
              const reader = new FileReader();
              reader.onload = () => res(String(reader.result).split(",")[1]);
              reader.onerror = rej;
              reader.readAsDataURL(blob);
            });
            const res = await base44.functions.invoke("transcribePersian", {
              audio_base64: b64,
              filename: `voice.${ext}`,
              mime,
              audio_url: file_url,
            }, { timeout: 90000 });
            if (res.data?.error) throw new Error(res.data.error);
            transcript = res?.data?.transcript || res?.data?.text || res?.data?.raw || "";
          } catch (te) {
            console.error("Transcription failed:", te);
            setError(te.message || "خطا در تبدیل صوت به متن");
          }
          resolved = true;
          clearTimeout(timeoutId);
          resolve({ file_url, transcript });
        } catch (e) {
          console.error("Voice processing failed:", e);
          setError("خطا در پردازش فایل صوتی");
          resolved = true;
          clearTimeout(timeoutId);
          resolve(null);
        } finally {
          setTranscribing(false);
        }
      };

      try {
        // Request any remaining data before stopping
        if (recorder.state === "recording") {
          try { recorder.requestData(); } catch {}
          recorder.stop();
        }
      } catch (e) {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeoutId);
          cleanup();
          resolve(null);
        }
      }
    });
  }, [cleanup]);

  const stopAndTranscribe = useCallback(() => {
    return stopAndProcess().then(result => result?.transcript || "");
  }, [stopAndProcess]);

  const stopAndGetUrl = useCallback(() => {
    return stopAndProcess();
  }, [stopAndProcess]);

  const cancelRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recordingRef.current) {
      recorder.onstop = null;
      try { if (recorder.state === "recording") recorder.stop(); } catch {}
    }
    cleanup();
  }, [cleanup]);

  const clearError = useCallback(() => setError(""), []);

  return { recording, recordingTime, transcribing, error, startRecording, stopAndTranscribe, stopAndGetUrl, cancelRecording, clearError };
}