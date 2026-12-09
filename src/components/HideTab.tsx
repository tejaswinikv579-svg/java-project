import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  calculateCapacity,
  formatBytes,
  getUtf8ByteLength,
  hideMessageInImageData,
  imageDataToPngBlob,
  type HideResult,
  type LoadedImage,
} from '../lib/stego';
import {
  AlertTriangleIcon,
  EyeIcon,
  EyeSlashIcon,
  FileTextIcon,
  InfoCircleIcon,
  LockIcon,
  ShieldPlusIcon,
  SpinnerIcon,
  SpeechBubbleIcon,
} from './Icons';
import { ImageDropzone } from './ImageDropzone';

export interface HideOutputPayload {
  result: HideResult;
  originalPreviewUrl: string;
}

interface HideTabProps {
  greetingName?: string;
  onToast: (type: 'success' | 'error', message: string) => void;
  onLogActivity: (action: 'hide', summary: string, status: 'success' | 'error') => void;
  onOutputChange: (output: HideOutputPayload | null) => void;
  submitSignal: number;
}

interface PasswordStrength {
  score: number;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  barClass: string;
  textClass: string;
}

function evaluatePasswordStrength(pw: string): PasswordStrength {
  let points = 0;
  if (pw.length >= 8) points++;
  if (pw.length >= 12) points++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) points++;
  if (/\d/.test(pw)) points++;
  if (/[^A-Za-z0-9]/.test(pw)) points++;

  if (points <= 1) {
    return { score: 1, label: 'Weak', barClass: 'bg-red-500', textClass: 'text-red-400' };
  }
  if (points === 2) {
    return { score: 2, label: 'Fair', barClass: 'bg-amber-400', textClass: 'text-amber-300' };
  }
  if (points === 3 || points === 4) {
    return { score: 3, label: 'Good', barClass: 'bg-[#22d3ee]', textClass: 'text-[#22d3ee]' };
  }
  return { score: 4, label: 'Strong', barClass: 'bg-[#22c55e]', textClass: 'text-[#22c55e]' };
}

export function HideTab({
  greetingName,
  onToast,
  onLogActivity,
  onOutputChange,
  submitSignal,
}: HideTabProps) {
  const messageId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const txtInputRef = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<LoadedImage | null>(null);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastOutputUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (image?.previewUrl) URL.revokeObjectURL(image.previewUrl);
    };
  }, [image]);

  useEffect(() => {
    return () => {
      if (lastOutputUrlRef.current) URL.revokeObjectURL(lastOutputUrlRef.current);
    };
  }, []);

  const clearPreviousOutput = useCallback(() => {
    if (lastOutputUrlRef.current) {
      URL.revokeObjectURL(lastOutputUrlRef.current);
      lastOutputUrlRef.current = null;
    }
    onOutputChange(null);
  }, [onOutputChange]);

  const hasPassword = password.length > 0;
  const usedBytes = useMemo(() => getUtf8ByteLength(message), [message]);
  const capacityBytes = useMemo(
    () => (image ? calculateCapacity(image.width, image.height, hasPassword) : 0),
    [image, hasPassword]
  );

  const remainingBytes = Math.max(0, capacityBytes - usedBytes);
  const usageRatio = image && capacityBytes > 0 ? usedBytes / capacityBytes : usedBytes > 0 ? 1.1 : 0;
  const usagePercent = Math.min(100, Math.round(usageRatio * 100));
  const isOverCapacity = Boolean(image && usedBytes > capacityBytes);
  const isAmberZone = Boolean(image && !isOverCapacity && usageRatio >= 0.8);
  const passwordsMismatch = hasPassword && confirmPassword !== password;

  const strength = useMemo(
    () => (hasPassword ? evaluatePasswordStrength(password) : null),
    [hasPassword, password]
  );

  const canSubmit = Boolean(
    image &&
      message.length > 0 &&
      !isOverCapacity &&
      !passwordsMismatch &&
      !isProcessing
  );

  const handleLoadTxt = async (file: File | undefined) => {
    if (!file) return;
    if (file.type && !file.type.startsWith('text/') && !file.name.toLowerCase().endsWith('.txt')) {
      onToast('error', 'Please select a plain .txt file.');
      return;
    }
    try {
      const text = await file.text();
      setMessage(text);
      setErrorMsg(null);
      onToast('success', `Loaded text from ${file.name}.`);
    } catch {
      onToast('error', 'Failed to read the selected text file.');
    } finally {
      if (txtInputRef.current) txtInputRef.current.value = '';
    }
  };

  const handleHide = useCallback(async () => {
    if (!image) {
      setErrorMsg('Choose an image first.');
      return;
    }
    if (!message) {
      setErrorMsg('Enter a secret message to hide.');
      return;
    }
    if (hasPassword && confirmPassword !== password) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (usedBytes > capacityBytes) {
      const msg = `Message is too long (${usedBytes} bytes). Maximum capacity for this image${hasPassword ? ' with password encryption' : ''} is ${capacityBytes} bytes.`;
      setErrorMsg(msg);
      onToast('error', msg);
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    clearPreviousOutput();

    try {
      const embedded = await hideMessageInImageData(image.imageData, message, password);
      const blob = await imageDataToPngBlob(embedded.stegoImageData);
      const url = URL.createObjectURL(blob);
      lastOutputUrlRef.current = url;

      const hideResult: HideResult = {
        blob,
        url,
        width: image.width,
        height: image.height,
        originalImageData: image.imageData,
        stegoImageData: embedded.stegoImageData,
        payloadBytes: embedded.payloadBytes,
        messageBytes: embedded.messageBytes,
        encrypted: embedded.encrypted,
      };

      onOutputChange({
        result: hideResult,
        originalPreviewUrl: image.previewUrl,
      });

      const summary = `${image.fileName} (${embedded.messageBytes} B${embedded.encrypted ? ', encrypted' : ''})`;
      onLogActivity('hide', summary, 'success');
      onToast('success', 'Protected image created. Ready to download.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not hide the message.';
      setErrorMsg(msg);
      onLogActivity('hide', `${image.fileName} — ${msg}`, 'error');
      onToast('error', msg);
    } finally {
      setIsProcessing(false);
    }
  }, [
    image,
    message,
    password,
    confirmPassword,
    hasPassword,
    usedBytes,
    capacityBytes,
    clearPreviousOutput,
    onOutputChange,
    onLogActivity,
    onToast,
  ]);

  const prevSignalRef = useRef(submitSignal);
  useEffect(() => {
    if (submitSignal !== prevSignalRef.current) {
      prevSignalRef.current = submitSignal;
      if (canSubmit) {
        void handleHide();
      }
    }
  }, [submitSignal, canSubmit, handleHide]);

  return (
    <div className="space-y-6">
      {greetingName && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3867d6]/25 pb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-white">
            Hello, <span className="text-[#22d3ee]">{greetingName}</span>
          </h2>
          <p className="text-xs text-[#8fa0c4]">
            Choose a cover image and encrypt or embed your message below.
          </p>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* LEFT COLUMN: Preview + Dashed Drop Zone */}
      <div className="lg:col-span-5 space-y-3">
        <ImageDropzone
          label="Cover Image"
          dropTitle="Drop your PNG image here"
          helperText="PNG, JPG, or WebP. Output is always saved as lossless PNG."
          image={image}
          onImageLoaded={(loaded) => {
            setImage(loaded);
            clearPreviousOutput();
            setErrorMsg(null);
          }}
          onClear={() => {
            setImage(null);
            clearPreviousOutput();
            setErrorMsg(null);
          }}
          onError={(msg) => onToast('error', msg)}
        />
      </div>

      {/* RIGHT COLUMN: Secret Message + Encryption Password + Capacity + CTA */}
      <div className="lg:col-span-7 space-y-5">
        {/* Secret Message */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={messageId}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#e8eefc]"
            >
              <SpeechBubbleIcon className="w-4 h-4 text-[#22d3ee]" />
              <span>Secret Message</span>
            </label>

            <div>
              <input
                ref={txtInputRef}
                type="file"
                accept=".txt,text/plain"
                className="sr-only"
                id="load-txt-input"
                onChange={(e) => void handleLoadTxt(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => txtInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3867d6]/40 bg-[#081026] px-2.5 py-1 text-xs font-medium text-[#8fa0c4] hover:border-[#22d3ee]/60 hover:text-[#e8eefc] transition-colors whitespace-nowrap shrink-0"
              >
                <FileTextIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                <span>Load .txt file</span>
              </button>
            </div>
          </div>

          <textarea
            id={messageId}
            rows={6}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Type your message here..."
            className="w-full min-h-[144px] resize-y rounded-xl border border-[#3867d6]/40 bg-[#081026] px-4 py-3 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
          />
        </div>

        {/* Encryption Password (optional) */}
        <div className="space-y-3">
          <div className="space-y-2">
            <label
              htmlFor={passwordId}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#e8eefc]"
            >
              <LockIcon className="w-4 h-4 text-[#22d3ee]" />
              <span>Encryption Password (optional)</span>
            </label>
            <div className="relative">
              <input
                id={passwordId}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorMsg(null);
                }}
                autoComplete="new-password"
                placeholder="Enter password..."
                className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] py-2.5 pl-4 pr-11 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8fa0c4] hover:bg-white/10 hover:text-[#e8eefc] transition-colors"
              >
                {showPassword ? <EyeIcon className="w-4 h-4" /> : <EyeSlashIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {hasPassword && (
            <div className="space-y-3 rounded-xl border border-[#3867d6]/30 bg-[#081026]/85 p-3.5">
              {/* Confirm password field */}
              <div className="space-y-1.5">
                <label
                  htmlFor={confirmPasswordId}
                  className="block text-xs font-semibold text-[#8fa0c4]"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id={confirmPasswordId}
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setErrorMsg(null);
                    }}
                    autoComplete="new-password"
                    placeholder="Re-enter password to confirm..."
                    className="w-full rounded-xl border border-[#3867d6]/40 bg-[#060b1f] py-2 pl-3.5 pr-10 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8fa0c4] hover:bg-white/10 hover:text-[#e8eefc] transition-colors"
                  >
                    {showConfirmPassword ? <EyeIcon className="w-4 h-4" /> : <EyeSlashIcon className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Password strength meter */}
              {strength && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#8fa0c4]">AES-256-GCM (+44 B overhead)</span>
                    <span className={`font-semibold ${strength.textClass}`}>
                      Strength: {strength.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          step <= strength.score ? strength.barClass : 'bg-[#1a2952]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {passwordsMismatch && (
                <p role="alert" className="text-xs font-medium text-red-400">
                  Passwords do not match. Confirm the password before hiding.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Message capacity info line + live progress bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 text-[#8fa0c4]">
              <InfoCircleIcon className="w-4 h-4 text-[#22d3ee] shrink-0" />
              <span>
                Message capacity:{' '}
                <strong className="font-semibold text-[#22d3ee] tabular-nums">
                  {image ? `${formatBytes(remainingBytes)} available` : 'Select an image'}
                </strong>
              </span>
            </div>
            <span
              className={`font-mono-tabular text-xs font-medium ${
                isOverCapacity
                  ? 'text-red-400'
                  : isAmberZone
                    ? 'text-amber-300'
                    : 'text-[#8fa0c4]'
              }`}
            >
              {image ? `${usedBytes} / ${capacityBytes} bytes` : `${usedBytes} bytes typed`}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Message byte capacity"
            aria-valuemin={0}
            aria-valuemax={image ? capacityBytes : 100}
            aria-valuenow={image ? Math.min(usedBytes, capacityBytes) : 0}
            className="h-2 w-full overflow-hidden rounded-full bg-[#081026] border border-[#3867d6]/25"
          >
            <div
              className={`h-full transition-all duration-150 ${
                isOverCapacity
                  ? 'bg-red-500'
                  : isAmberZone
                    ? 'bg-amber-400'
                    : 'pv-primary-gradient'
              }`}
              style={{ width: `${image ? usagePercent : 0}%` }}
            />
          </div>

          {isOverCapacity && image && (
            <p className="text-xs font-medium text-red-400">
              Message is too long ({usedBytes} bytes). This image can hold up to {capacityBytes} bytes{hasPassword ? ' with password encryption' : ''}.
            </p>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-500/45 bg-red-950/45 px-4 py-3 text-xs sm:text-sm text-red-200"
          >
            <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Full-width gradient Hide CTA */}
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleHide()}
          className="pv-primary-gradient flex w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:transform-none"
        >
          {isProcessing ? (
            <>
              <SpinnerIcon className="w-4 h-4" />
              <span>Hiding Message in Image...</span>
            </>
          ) : (
            <>
              <ShieldPlusIcon className="w-4 h-4" />
              <span>Hide Message in Image</span>
            </>
          )}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8fa0c4]">
          <span>
            Output alpha is flattened to 255. Always share as PNG (JPG and messaging apps destroy hidden data).
          </span>
          <span className="shrink-0">
            Shortcut: <kbd className="rounded border border-[#3867d6]/40 bg-[#081026] px-1.5 py-0.5 font-mono text-[10px] text-[#e8eefc]">Ctrl+Enter</kbd>
          </span>
        </div>
      </div>
    </div>
    </div>
  );
}
