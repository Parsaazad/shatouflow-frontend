import React, { useEffect, useRef, useState } from "react";
import { clampPan, coverZoom, sourceSquare } from "@/lib/avatarCropMath";

function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("فقط عکس مجاز است"));
    };
    img.src = url;
  });
}

export default function AvatarCropDialog({ file, onCancel, onConfirm }) {
  const stageRef = useRef(null);
  const viewRef = useRef({ zoom: 1, panX: 0, panY: 0, minZoom: 1, maxZoom: 4 });
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const drag = useRef(null);
  const fitted = useRef(false);
  const [tick, setTick] = useState(0);
  const [diameter, setDiameter] = useState(280);
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const bump = () => setTick((n) => n + 1);

  useEffect(() => {
    let alive = true;
    let currentUrl = "";
    setError("");
    setImage(null);
    fitted.current = false;
    readImage(file).then(({ img, url }) => {
      currentUrl = url;
      if (!alive) {
        URL.revokeObjectURL(url);
        return;
      }
      setImage({ img, url });
    }).catch(() => {
      if (alive) setError("فقط عکس مجاز است");
    });
    return () => {
      alive = false;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [file]);

  useEffect(() => {
    if (!image?.url) return undefined;
    return () => URL.revokeObjectURL(image.url);
  }, [image]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const measure = () => {
      const rect = stage.getBoundingClientRect();
      const next = Math.round(Math.min(rect.width, rect.height, 360) * 0.78);
      setDiameter(Math.max(220, next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!image) return;
    const minZoom = coverZoom(image.img.naturalWidth, image.img.naturalHeight, diameter);
    const prev = viewRef.current;
    const zoom = fitted.current
      ? Math.min(Math.max(prev.zoom, minZoom), minZoom * 4)
      : minZoom;
    fitted.current = true;
    const dw = image.img.naturalWidth * zoom;
    const dh = image.img.naturalHeight * zoom;
    viewRef.current = {
      zoom,
      minZoom,
      maxZoom: minZoom * 4,
      panX: clampPan(prev.panX || 0, dw, diameter),
      panY: clampPan(prev.panY || 0, dh, diameter),
    };
    bump();
  }, [image, diameter]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onCancel]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const onWheel = (event) => {
      if (!image) return;
      event.preventDefault();
      const view = viewRef.current;
      const nextZoom = Math.min(view.maxZoom, Math.max(view.minZoom, view.zoom * (event.deltaY < 0 ? 1.08 : 0.92)));
      const dw = image.img.naturalWidth * nextZoom;
      const dh = image.img.naturalHeight * nextZoom;
      viewRef.current = {
        ...view,
        zoom: nextZoom,
        panX: clampPan(view.panX, dw, diameter),
        panY: clampPan(view.panY, dh, diameter),
      };
      bump();
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [image, diameter]);

  const applyZoom = (nextZoom) => {
    if (!image) return;
    const view = viewRef.current;
    const zoom = Math.min(view.maxZoom, Math.max(view.minZoom, nextZoom));
    const dw = image.img.naturalWidth * zoom;
    const dh = image.img.naturalHeight * zoom;
    viewRef.current = {
      ...view,
      zoom,
      panX: clampPan(view.panX, dw, diameter),
      panY: clampPan(view.panY, dh, diameter),
    };
    bump();
  };

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      drag.current = { x: event.clientX, y: event.clientY, panX: viewRef.current.panX, panY: viewRef.current.panY };
      pinch.current = null;
    } else if (pointers.current.size === 2 && image) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
        zoom: viewRef.current.zoom,
      };
      drag.current = null;
    }
  };

  const onPointerMove = (event) => {
    if (!pointers.current.has(event.pointerId) || !image) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      applyZoom(pinch.current.zoom * (dist / pinch.current.dist));
      return;
    }
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    const view = viewRef.current;
    const dw = image.img.naturalWidth * view.zoom;
    const dh = image.img.naturalHeight * view.zoom;
    viewRef.current = {
      ...view,
      panX: clampPan(drag.current.panX + dx, dw, diameter),
      panY: clampPan(drag.current.panY + dy, dh, diameter),
    };
    bump();
  };

  const onPointerUp = (event) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) drag.current = null;
    if (pointers.current.size === 1) {
      const left = [...pointers.current.values()][0];
      drag.current = { x: left.x, y: left.y, panX: viewRef.current.panX, panY: viewRef.current.panY };
    }
  };

  const confirm = async () => {
    if (!image || saving) return;
    setSaving(true);
    try {
      const view = viewRef.current;
      const { sx, sy, sw, sh } = sourceSquare({
        naturalWidth: image.img.naturalWidth,
        naturalHeight: image.img.naturalHeight,
        zoom: view.zoom,
        panX: view.panX,
        panY: view.panY,
        diameter,
      });
      const canvas = document.createElement("canvas");
      const out = 512;
      canvas.width = out;
      canvas.height = out;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image.img, sx, sy, sw, sh, 0, 0, out, out);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else canvas.toBlob((fallback) => (fallback ? resolve(fallback) : reject(new Error("fail"))), "image/jpeg", 0.92);
        }, "image/webp", 0.9);
      });
      await onConfirm(blob);
    } catch {
      setError("بارگذاری عکس ناموفق بود");
      setSaving(false);
    }
  };

  const view = viewRef.current;
  const frame = image
    ? sourceSquare({
      naturalWidth: image.img.naturalWidth,
      naturalHeight: image.img.naturalHeight,
      zoom: view.zoom,
      panX: view.panX,
      panY: view.panY,
      diameter,
    })
    : null;
  const maskId = "avatar-crop-hole";

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col" role="dialog" aria-modal="true" aria-label="برش عکس پروفایل">
      <div
        ref={stageRef}
        className="relative flex-1 overflow-hidden"
        style={{ touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {frame && (
          <img
            src={image.url}
            alt=""
            draggable={false}
            className="absolute max-w-none select-none"
            style={{
              width: frame.displayW,
              height: frame.displayH,
              left: `calc(50% - ${diameter / 2}px + ${(diameter - frame.displayW) / 2 + view.panX}px)`,
              top: `calc(50% - ${diameter / 2}px + ${(diameter - frame.displayH) / 2 + view.panY}px)`,
            }}
          />
        )}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect width="100%" height="100%" fill="white" />
              <circle cx="50%" cy="50%" r={diameter / 2} fill="black" />
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="rgba(0,0,0,0.62)" mask={`url(#${maskId})`} />
          <circle cx="50%" cy="50%" r={diameter / 2} fill="none" stroke="white" strokeWidth="2" />
        </svg>
      </div>
      {error && <p className="text-center text-sm text-red-300 px-4">{error}</p>}
      {image && (
        <label className="px-6 pb-2 flex items-center gap-3">
          <span className="sr-only">بزرگ‌نمایی</span>
          <input
            type="range"
            min={view.minZoom}
            max={view.maxZoom}
            step={(view.maxZoom - view.minZoom) / 40 || 0.01}
            value={view.zoom}
            onChange={(event) => applyZoom(Number(event.target.value))}
            className="w-full accent-white"
          />
        </label>
      )}
      <div className="flex gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onCancel} className="flex-1 min-h-11 rounded-xl bg-white/10 font-medium">انصراف</button>
        <button type="button" onClick={confirm} disabled={!image || saving || !!error} className="flex-1 min-h-11 rounded-xl bg-white text-black font-semibold disabled:opacity-40">تأیید</button>
      </div>
      <span className="sr-only">{tick}</span>
    </div>
  );
}
