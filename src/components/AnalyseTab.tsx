import { useCallback, useEffect, useRef, useState } from 'react';
import { analyseImageData, type AnalysisReport, type LoadedImage } from '../lib/stego';
import { CheckCircleIcon, InfoCircleIcon, LockIcon, MagnifierIcon, SpinnerIcon } from './Icons';
import { ImageDropzone } from './ImageDropzone';

interface AnalyseTabProps {
  onToast: (type: 'success' | 'error', message: string) => void;
  onLogActivity: (action: 'analyse', summary: string, status: 'success' | 'error') => void;
  submitSignal: number;
}

export function AnalyseTab({ onToast, onLogActivity, submitSignal }: AnalyseTabProps) {
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);

  useEffect(() => {
    return () => {
      if (image?.previewUrl) URL.revokeObjectURL(image.previewUrl);
    };
  }, [image]);

  const runAnalysis = useCallback(
    (target: LoadedImage) => {
      setIsAnalysing(true);
      try {
        const result = analyseImageData(target.imageData);
        setReport(result);
        const statusSummary = result.hasHiddenMessage
          ? `${target.fileName} — hidden message detected${result.isPasswordProtected ? ' (password-protected)' : ''}`
          : `${target.fileName} — no hidden message`;
        onLogActivity('analyse', statusSummary, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to analyse image.';
        onLogActivity('analyse', `${target.fileName} — ${msg}`, 'error');
        onToast('error', msg);
      } finally {
        setIsAnalysing(false);
      }
    },
    [onLogActivity, onToast]
  );

  const prevSignalRef = useRef(submitSignal);
  useEffect(() => {
    if (submitSignal !== prevSignalRef.current) {
      prevSignalRef.current = submitSignal;
      if (image && !isAnalysing) {
        runAnalysis(image);
      }
    }
  }, [submitSignal, image, isAnalysing, runAnalysis]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      <div className="lg:col-span-5 space-y-4">
        <ImageDropzone
          label="Image to Inspect"
          dropTitle="Drop any image to inspect"
          helperText="Checks dimensions, byte capacity, and header flags without revealing message contents."
          image={image}
          onImageLoaded={(loaded) => {
            setImage(loaded);
            runAnalysis(loaded);
          }}
          onClear={() => {
            setImage(null);
            setReport(null);
          }}
          onError={(msg) => onToast('error', msg)}
        />

        {image && (
          <button
            type="button"
            disabled={isAnalysing}
            onClick={() => runAnalysis(image)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#3867d6]/45 bg-[#081026] px-4 py-2 text-xs font-medium text-[#e8eefc] hover:border-[#22d3ee]/60 transition-colors whitespace-nowrap shrink-0"
          >
            {isAnalysing ? <SpinnerIcon className="w-4 h-4" /> : <MagnifierIcon className="w-4 h-4 text-[#22d3ee]" />}
            <span>Re-analyse image</span>
          </button>
        )}
      </div>

      <div className="lg:col-span-7">
        {!report ? (
          <div className="rounded-2xl border border-[#3867d6]/30 bg-[#081026]/80 p-8 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#13224a] text-[#22d3ee]">
              <MagnifierIcon className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#e8eefc]">Inspection Report</h3>
            <p className="mt-1.5 text-sm text-[#8fa0c4]">
              Upload any image to check its dimensions, storage capacity, and whether a Pixel Vault header is present.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#3867d6]/40 bg-[#081026]/90 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#3867d6]/25">
              <h3 className="text-base font-semibold text-[#e8eefc]">Image Report Card</h3>
              <span className="font-mono-tabular text-xs font-semibold text-[#22d3ee]">
                {report.width} × {report.height} px
              </span>
            </div>

            <dl className="divide-y divide-[#3867d6]/20 text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#8fa0c4]">Width</dt>
                <dd className="font-mono-tabular font-semibold text-[#e8eefc]">
                  {report.width.toLocaleString()} px
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#8fa0c4]">Height</dt>
                <dd className="font-mono-tabular font-semibold text-[#e8eefc]">
                  {report.height.toLocaleString()} px
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-[#8fa0c4]">Plain capacity</dt>
                <dd className="text-right font-mono-tabular font-semibold text-[#22d3ee]">
                  <div>{report.plainCapacityBytes.toLocaleString()} bytes</div>
                  <div className="text-xs font-normal text-[#8fa0c4]">
                    approx. {report.approxCharsPlain.toLocaleString()} characters
                  </div>
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-[#8fa0c4]">Encrypted capacity</dt>
                <dd className="text-right font-mono-tabular font-semibold text-[#22d3ee]">
                  <div>{report.encryptedCapacityBytes.toLocaleString()} bytes</div>
                  <div className="text-xs font-normal text-[#8fa0c4]">
                    approx. {report.approxCharsEncrypted.toLocaleString()} characters
                  </div>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#8fa0c4]">Hidden message</dt>
                <dd className="flex items-center gap-1.5 font-semibold text-[#e8eefc]">
                  {report.hasHiddenMessage ? (
                    <>
                      <CheckCircleIcon className="w-4 h-4 text-[#22c55e]" />
                      <span className="text-[#22c55e]">Yes (header detected)</span>
                    </>
                  ) : (
                    <span className="text-[#8fa0c4]">No hidden message detected</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[#8fa0c4]">Password protected</dt>
                <dd className="flex items-center gap-1.5 font-semibold text-[#e8eefc]">
                  {!report.hasHiddenMessage ? (
                    <span className="font-normal text-[#8fa0c4]">Not applicable</span>
                  ) : report.isPasswordProtected ? (
                    <>
                      <LockIcon className="w-4 h-4 text-[#22d3ee]" />
                      <span className="text-[#22d3ee]">Yes (AES-256-GCM)</span>
                    </>
                  ) : (
                    <span>No</span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#3867d6]/25 bg-[#0f1a38]/80 px-3.5 py-2.5 text-xs text-[#8fa0c4]">
              <InfoCircleIcon className="w-4 h-4 shrink-0 mt-0.5 text-[#22d3ee]" />
              <span>
                Analyse inspects dimensions and the 7-byte header only. Message contents are never revealed here.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
