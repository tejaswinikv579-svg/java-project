import { useId, useRef, useState } from 'react';
import { formatBytes, loadImageFile, type LoadedImage } from '../lib/stego';
import {
  AlertTriangleIcon,
  CloudUploadIcon,
  FolderOpenIcon,
  ImageFileIcon,
  SpinnerIcon,
  TrashIcon,
} from './Icons';

interface ImageDropzoneProps {
  label?: string;
  dropTitle?: string;
  helperText?: string;
  image: LoadedImage | null;
  onImageLoaded: (image: LoadedImage) => void;
  onClear?: () => void;
  onError: (message: string) => void;
}

export function ImageDropzone({
  label = 'Cover Image',
  dropTitle = 'Drop your PNG image here',
  helperText = 'Supports PNG, JPG, WebP, and BMP. Processed locally in your browser.',
  image,
  onImageLoaded,
  onClear,
  onError,
}: ImageDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function processFile(file: File | undefined) {
    if (!file) return;
    setLocalError(null);
    setIsLoading(true);
    try {
      const loaded = await loadImageFile(file);
      onImageLoaded(loaded);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load image.';
      setLocalError(msg);
      onError(msg);
    } finally {
      setIsLoading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={label}
        onChange={(e) => void processFile(e.target.files?.[0])}
      />

      {/* Large Image Preview with rounded corners and thin blue border */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#8fa0c4]">
            {label}
          </span>
          {image && onClear && (
            <button
              type="button"
              onClick={() => {
                setLocalError(null);
                onClear();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8fa0c4] hover:text-[#e8eefc] transition-colors whitespace-nowrap shrink-0"
            >
              <TrashIcon className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#3867d6]/45 bg-[#070d24] shadow-[inset_0_0_30px_rgba(30,200,232,0.06)]">
          <div className="flex h-52 sm:h-60 w-full items-center justify-center p-3">
            {image ? (
              <img
                src={image.previewUrl}
                alt={`Preview of ${image.fileName}`}
                className="max-h-full max-w-full rounded-lg object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-center text-[#8fa0c4]">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#3867d6]/30 bg-[#0f1a38]/80 text-[#22d3ee]/70">
                  <ImageFileIcon className="w-6 h-6" />
                </div>
                <p className="text-xs text-[#8fa0c4]">
                  Cover image preview will appear here
                </p>
              </div>
            )}
          </div>

          {image && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3867d6]/30 bg-[#0a132e]/90 px-4 py-2.5 text-xs">
              <span className="truncate font-medium text-[#e8eefc] max-w-[210px]" title={image.fileName}>
                {image.fileName}
              </span>
              <div className="flex items-center gap-2 text-[#8fa0c4] tabular-nums">
                <span className="text-[#22d3ee] font-medium">
                  {image.width} × {image.height} px
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(image.fileSize)}</span>
                {image.hasTransparency && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Alpha present</span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dashed-border drop zone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void processFile(e.dataTransfer.files?.[0]);
        }}
        className={`cursor-pointer rounded-2xl border-2 border-dashed px-5 py-6 text-center transition-all duration-200 ${
          isDragging
            ? 'border-[#22d3ee] bg-[#132552]/80 shadow-[0_0_28px_rgba(34,211,238,0.28)]'
            : 'border-[#3b5bdb]/50 bg-[#0a132e]/70 hover:border-[#22d3ee]/70 hover:bg-[#0e193b]'
        }`}
      >
        <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#13224a] text-[#22d3ee] shadow-[0_0_16px_rgba(34,211,238,0.2)]">
          {isLoading ? <SpinnerIcon className="w-6 h-6" /> : <CloudUploadIcon className="w-6 h-6" />}
        </div>
        <p className="text-sm font-medium text-[#e8eefc]">
          {isLoading ? 'Decoding image pixels...' : dropTitle}
        </p>
        <p className="mt-1 text-xs text-[#8fa0c4]">{helperText}</p>

        <div className="mt-4">
          <span className="pv-primary-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-md transition-all duration-200 whitespace-nowrap">
            <FolderOpenIcon className="w-4 h-4" />
            <span>Browse Image</span>
          </span>
        </div>
      </div>

      {localError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/45 px-3.5 py-2.5 text-xs text-red-200"
        >
          <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>{localError}</span>
        </div>
      )}
    </div>
  );
}
