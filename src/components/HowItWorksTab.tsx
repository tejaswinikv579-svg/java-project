import { useId, useMemo, useState } from 'react';
import { InfoCircleIcon } from './Icons';

interface SamplePixel {
  r: number;
  g: number;
  b: number;
}

const DEFAULT_PIXELS: SamplePixel[] = [
  { r: 58, g: 132, b: 174 },
  { r: 72, g: 146, b: 185 },
  { r: 94, g: 160, b: 192 },
  { r: 118, g: 173, b: 198 },
  { r: 140, g: 185, b: 204 },
  { r: 162, g: 197, b: 211 },
  { r: 180, g: 207, b: 218 },
  { r: 194, g: 215, b: 224 },
  { r: 122, g: 168, b: 178 },
  { r: 88, g: 151, b: 169 },
  { r: 63, g: 129, b: 158 },
  { r: 44, g: 108, b: 141 },
  { r: 52, g: 119, b: 152 },
  { r: 82, g: 144, b: 176 },
  { r: 112, g: 166, b: 194 },
  { r: 136, g: 181, b: 205 },
  { r: 155, g: 192, b: 212 },
  { r: 171, g: 202, b: 220 },
  { r: 188, g: 212, b: 227 },
  { r: 201, g: 220, b: 232 },
  { r: 96, g: 148, b: 172 },
  { r: 74, g: 130, b: 159 },
];

function toBinary8(val: number): string {
  return val.toString(2).padStart(8, '0');
}

export function HowItWorksTab() {
  const wordInputId = useId();
  const [word, setWord] = useState('Hi');
  const [pixelOffset, setPixelOffset] = useState(0);

  const sanitizedWord = word.slice(0, 8);

  const byteEntries = useMemo(() => {
    const bytes = new TextEncoder().encode(sanitizedWord);
    return Array.from(bytes).map((byte, idx) => {
      const bits: number[] = [];
      for (let pos = 7; pos >= 0; pos--) {
        bits.push((byte >> pos) & 1);
      }
      return {
        index: idx,
        byte,
        hex: byte.toString(16).toUpperCase().padStart(2, '0'),
        bits,
      };
    });
  }, [sanitizedWord]);

  const allBits = useMemo(() => byteEntries.flatMap((entry) => entry.bits), [byteEntries]);

  const pixelTransformations = useMemo(() => {
    const neededPixels = Math.ceil(allBits.length / 3);
    const list = [];

    for (let p = 0; p < neededPixels; p++) {
      const src = DEFAULT_PIXELS[(p + pixelOffset) % DEFAULT_PIXELS.length];
      const bitR = allBits[p * 3];
      const bitG = allBits[p * 3 + 1];
      const bitB = allBits[p * 3 + 2];

      const newR = bitR !== undefined ? (src.r & 0xfe) | bitR : src.r;
      const newG = bitG !== undefined ? (src.g & 0xfe) | bitG : src.g;
      const newB = bitB !== undefined ? (src.b & 0xfe) | bitB : src.b;

      list.push({
        pixelNumber: p + 1,
        before: src,
        after: { r: newR, g: newG, b: newB },
        channels: [
          { name: 'R', before: src.r, bit: bitR, after: newR },
          { name: 'G', before: src.g, bit: bitG, after: newG },
          { name: 'B', before: src.b, bit: bitB, after: newB },
        ],
      });
    }
    return list;
  }, [allBits, pixelOffset]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#3867d6]/25">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#22d3ee]">
            <InfoCircleIcon className="w-4 h-4" />
            <span>How Pixel Vault Works (Interactive LSB Explainer)</span>
          </div>
          <p className="text-sm text-[#8fa0c4] leading-relaxed">
            Each pixel stores 3 bits—one in the least significant bit (LSB) of Red, Green, and Blue. When a password is set, the message is first encrypted using PBKDF2-SHA256 (120,000 iterations) and AES-256-GCM before embedding.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor={wordInputId}
              className="block text-xs font-semibold text-[#e8eefc]"
            >
              Sample word (max 8 chars)
            </label>
            <input
              id={wordInputId}
              type="text"
              maxLength={8}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Hi"
              className="w-40 rounded-xl border border-[#3867d6]/40 bg-[#081026] px-3.5 py-2 text-sm font-medium text-[#e8eefc] focus:border-[#22d3ee]"
            />
          </div>
          <button
            type="button"
            onClick={() => setPixelOffset((o) => (o + 3) % DEFAULT_PIXELS.length)}
            className="rounded-xl border border-[#3867d6]/45 bg-[#081026] px-3.5 py-2 text-xs font-medium text-[#e8eefc] hover:border-[#22d3ee]/60 transition-colors whitespace-nowrap shrink-0"
          >
            Cycle sample colours
          </button>
        </div>
      </div>

      {/* Step 1: Word to Binary Bits */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#e8eefc]">
            01. Text converted to binary bits (MSB first)
          </h3>
          <span className="font-mono-tabular text-xs text-[#22d3ee]">
            {byteEntries.length} bytes · {allBits.length} bits total
          </span>
        </div>

        {byteEntries.length === 0 ? (
          <p className="rounded-xl border border-[#3867d6]/30 bg-[#081026] px-4 py-3 text-sm text-[#8fa0c4]">
            Type at least one character above to inspect its binary representation.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {byteEntries.map((entry) => (
              <div
                key={entry.index}
                className="rounded-xl border border-[#3867d6]/30 bg-[#081026] p-3.5"
              >
                <div className="flex items-center justify-between text-xs text-[#8fa0c4] pb-2">
                  <span>Byte {entry.index + 1}</span>
                  <span className="font-mono-tabular">
                    Dec {entry.byte} · 0x{entry.hex}
                  </span>
                </div>
                <div className="flex items-center gap-1 font-mono-tabular text-sm">
                  {entry.bits.map((b, bitIdx) => (
                    <span
                      key={bitIdx}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded border text-xs font-semibold ${
                        b === 1
                          ? 'border-[#22d3ee]/50 bg-[#122a4d] text-[#22d3ee]'
                          : 'border-[#3867d6]/25 bg-[#060b1f] text-[#8fa0c4]'
                      }`}
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Step 2: Pixels Before & After */}
      {pixelTransformations.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#e8eefc]">
              02. Replacing the last bit of R, G, and B across {pixelTransformations.length}{' '}
              {pixelTransformations.length === 1 ? 'pixel' : 'pixels'}
            </h3>
            <span className="font-mono-tabular text-xs text-[#8fa0c4]">
              Formula: (channel &amp; 0xFE) | bit
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pixelTransformations.map((px) => (
              <div
                key={px.pixelNumber}
                className="rounded-xl border border-[#3867d6]/35 bg-[#081026] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#e8eefc]">
                    Pixel #{px.pixelNumber}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-[#8fa0c4]">
                    <div className="flex items-center gap-1.5">
                      <span>Before</span>
                      <span
                        className="inline-block h-6 w-9 rounded border border-white/20"
                        style={{ backgroundColor: `rgb(${px.before.r}, ${px.before.g}, ${px.before.b})` }}
                        title={`Original RGB(${px.before.r}, ${px.before.g}, ${px.before.b})`}
                      />
                    </div>
                    <span aria-hidden="true">→</span>
                    <div className="flex items-center gap-1.5">
                      <span>After</span>
                      <span
                        className="inline-block h-6 w-9 rounded border border-white/20"
                        style={{ backgroundColor: `rgb(${px.after.r}, ${px.after.g}, ${px.after.b})` }}
                        title={`Modified RGB(${px.after.r}, ${px.after.g}, ${px.after.b})`}
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono-tabular">
                    <thead>
                      <tr className="border-b border-[#3867d6]/25 text-[#8fa0c4]">
                        <th className="py-1.5 pr-2 font-medium">Ch</th>
                        <th className="py-1.5 pr-2 font-medium">Original</th>
                        <th className="py-1.5 pr-2 font-medium">Bit</th>
                        <th className="py-1.5 font-medium">New</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3867d6]/15">
                      {px.channels.map((ch) => {
                        const beforeBin = toBinary8(ch.before);
                        const afterBin = toBinary8(ch.after);
                        const changed = ch.before !== ch.after;

                        return (
                          <tr key={ch.name}>
                            <td className="py-1.5 pr-2 font-semibold text-[#e8eefc]">
                              {ch.name}
                            </td>
                            <td className="py-1.5 pr-2 text-[#8fa0c4]">
                              <span className="inline-block w-7">{ch.before}</span>
                              <span className="opacity-75">({beforeBin.slice(0, 7)}</span>
                              <span className="font-bold text-[#e8eefc] underline decoration-[#22d3ee]">
                                {beforeBin.slice(7)}
                              </span>
                              <span className="opacity-75">)</span>
                            </td>
                            <td className="py-1.5 pr-2">
                              {ch.bit === undefined ? (
                                <span className="text-[#63769d]">—</span>
                              ) : (
                                <span className="font-bold text-[#22d3ee]">{ch.bit}</span>
                              )}
                            </td>
                            <td className="py-1.5 text-[#e8eefc]">
                              <span className="inline-block w-7 font-semibold">{ch.after}</span>
                              <span className="opacity-75">({afterBin.slice(0, 7)}</span>
                              <span
                                className={`font-bold ${
                                  changed ? 'text-[#22d3ee]' : 'text-[#e8eefc]'
                                }`}
                              >
                                {afterBin.slice(7)}
                              </span>
                              <span className="opacity-75">)</span>
                              {changed && (
                                <span className="ml-1.5 text-[11px] text-[#22d3ee]">
                                  {ch.after > ch.before ? '+1' : '-1'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs leading-relaxed text-[#8fa0c4]">
            Each R, G, or B value shifts by at most 1 out of 255. Compare the Before and After swatches above—the difference is imperceptible to the human eye while storing all {allBits.length} bits losslessly.
          </p>
        </div>
      )}
    </div>
  );
}
