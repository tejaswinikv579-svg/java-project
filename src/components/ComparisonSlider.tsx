import { useRef, useState } from 'react';
import { SplitHandleIcon } from './Icons';

interface ComparisonSliderProps {
  originalUrl: string;
  modifiedUrl: string;
  width: number;
  height: number;
}

export function ComparisonSlider({
  originalUrl,
  modifiedUrl,
  width,
  height,
}: ComparisonSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);

  function updatePositionFromClientX(clientX: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, pct)));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8fa0c4]">
        <span>Drag slider to compare original (left) and protected PNG (right)</span>
        <span className="font-mono-tabular text-[#22d3ee]">Split: {Math.round(position)}%</span>
      </div>

      <div
        ref={containerRef}
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updatePositionFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          updatePositionFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        className="relative w-full overflow-hidden rounded-xl border border-[#3867d6]/40 bg-[#070d24] select-none touch-none"
        style={{
          aspectRatio: `${width} / ${height}`,
          maxHeight: '420px',
        }}
      >
        <img
          src={modifiedUrl}
          alt="Protected PNG with hidden message"
          draggable={false}
          className="h-full w-full object-contain pointer-events-none"
        />

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            clipPath: `inset(0 ${100 - position}% 0 0)`,
          }}
        >
          <img
            src={originalUrl}
            alt="Original uploaded image"
            draggable={false}
            className="h-full w-full object-contain"
          />
        </div>

        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#22d3ee] shadow-[0_0_12px_rgba(34,211,238,0.85)]"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[#22d3ee] bg-[#0a1230] text-[#22d3ee] shadow-[0_0_16px_rgba(34,211,238,0.5)]">
            <SplitHandleIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="pointer-events-none absolute top-2.5 left-2.5 rounded-md bg-[#060b1f]/85 border border-white/10 px-2 py-0.5 text-[11px] font-medium text-[#e8eefc]">
          Original
        </div>
        <div className="pointer-events-none absolute top-2.5 right-2.5 rounded-md bg-[#6d3ff0]/85 border border-[#22d3ee]/40 px-2 py-0.5 text-[11px] font-medium text-white">
          Stego PNG
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor="comparison-range" className="text-xs font-medium text-[#8fa0c4] whitespace-nowrap">
          Slider position
        </label>
        <input
          id="comparison-range"
          type="range"
          min={0}
          max={100}
          value={Math.round(position)}
          onChange={(e) => setPosition(Number(e.target.value))}
          className="w-full accent-[#22d3ee]"
        />
      </div>
    </div>
  );
}
