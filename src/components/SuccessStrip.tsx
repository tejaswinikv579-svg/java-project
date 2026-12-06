import { useState } from 'react';
import { formatBytes, generateDifferenceMap } from '../lib/stego';
import { ComparisonSlider } from './ComparisonSlider';
import type { HideOutputPayload } from './HideTab';
import {
  CheckCircleIcon,
  ChevronDownIcon,
  DownloadIcon,
  ImageFileIcon,
  LayersIcon,
} from './Icons';

interface SuccessStripProps {
  output: HideOutputPayload;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export function SuccessStrip({ output, onToast }: SuccessStripProps) {
  const { result, originalPreviewUrl } = output;
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [diffMap, setDiffMap] = useState<{
    dataUrl: string;
    changedPixels: number;
    changedChannels: number;
  } | null>(null);

  const handleShowDiffMap = () => {
    try {
      const map = generateDifferenceMap(result.originalImageData, result.stegoImageData);
      setDiffMap(map);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to generate difference map.');
    }
  };

  return (
    <section aria-label="Protected image ready" className="space-y-3">
      {/* Green-tinted Success Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#22c55e]/45 bg-[#22c55e]/10 px-5 py-4 shadow-[0_0_30px_rgba(34,197,94,0.12)] backdrop-blur-md">
        {/* Left: check-circle + bold green text */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#22c55e]/15 text-[#22c55e]">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
          <p className="text-sm sm:text-base font-bold text-[#22c55e]">
            Your protected image is ready!
          </p>
        </div>

        {/* Middle: darker inset box with image-file icon, stego_image.png, and file size */}
        <div className="flex items-center gap-3 rounded-xl border border-[#22c55e]/25 bg-[#071124]/85 px-4 py-2.5">
          <ImageFileIcon className="w-5 h-5 shrink-0 text-[#22d3ee]" />
          <div className="leading-tight">
            <div className="text-xs sm:text-sm font-bold text-[#e8eefc]">stego_image.png</div>
            <div className="text-xs text-[#8fa0c4] tabular-nums">
              {formatBytes(result.blob.size)} · {result.width} × {result.height} px
            </div>
          </div>
        </div>

        {/* Right: outlined Download Stego Image button */}
        <a
          href={result.url}
          download="stego_image.png"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#22c55e]/60 bg-[#081529]/80 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#e8eefc] hover:border-[#22c55e] hover:bg-[#22c55e]/15 hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap shrink-0"
        >
          <DownloadIcon className="w-4 h-4 text-[#22c55e]" />
          <span>Download Stego Image</span>
        </a>
      </div>

      {/* Collapsible area for Before/After Slider & Difference Map */}
      <div className="pv-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <button
            type="button"
            aria-expanded={inspectorOpen}
            onClick={() => setInspectorOpen((open) => !open)}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#e8eefc] hover:text-[#22d3ee] transition-colors"
          >
            <ChevronDownIcon
              className={`w-4 h-4 text-[#22d3ee] transition-transform duration-200 ${
                inspectorOpen ? 'rotate-180' : ''
              }`}
            />
            <span>Before / After Slider &amp; Difference Map</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInspectorOpen(true);
              handleShowDiffMap();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3867d6]/45 bg-[#081026] px-3 py-1.5 text-xs font-medium text-[#e8eefc] hover:border-[#22d3ee]/60 transition-colors whitespace-nowrap shrink-0"
          >
            <LayersIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
            <span>Difference map</span>
          </button>
        </div>

        {inspectorOpen && (
          <div className="border-t border-[#3867d6]/25 p-5 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className={diffMap ? 'lg:col-span-6 space-y-2.5' : 'lg:col-span-12 space-y-2.5'}>
                <h3 className="text-sm font-semibold text-[#e8eefc]">
                  Before and After Comparison
                </h3>
                <ComparisonSlider
                  originalUrl={originalPreviewUrl}
                  modifiedUrl={result.url}
                  width={result.width}
                  height={result.height}
                />
              </div>

              {diffMap && (
                <div className="lg:col-span-6 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#e8eefc]">
                      Amplified Difference Map
                    </h3>
                    <span className="font-mono-tabular text-xs text-[#22d3ee]">
                      {diffMap.changedPixels.toLocaleString()} pixels · {diffMap.changedChannels.toLocaleString()} channels altered
                    </span>
                  </div>
                  <div
                    className="overflow-hidden rounded-xl border border-[#3867d6]/40 bg-black"
                    style={{
                      aspectRatio: `${result.width} / ${result.height}`,
                      maxHeight: '420px',
                    }}
                  >
                    <img
                      src={diffMap.dataUrl}
                      alt="Amplified difference map showing modified pixels"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-[#8fa0c4]">
                    Changed RGB values are amplified 255× against black so you can see where bits changed. In the normal image, shifting a channel by 1 out of 255 is completely invisible to the human eye.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
