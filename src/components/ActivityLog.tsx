import type { ActivityEntry } from '../lib/activity';
import { AlertTriangleIcon, CheckCircleIcon, TrashIcon } from './Icons';

interface ActivityLogProps {
  entries: ActivityEntry[];
  onClear: () => void;
}

const ACTION_LABELS: Record<ActivityEntry['action'], string> = {
  hide: 'Hide',
  reveal: 'Extract',
  analyse: 'Analyse',
};

function formatTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ActivityLog({ entries, onClear }: ActivityLogProps) {
  return (
    <section
      aria-labelledby="recent-activity-heading"
      className="pv-card p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#3867d6]/25">
        <div>
          <h2
            id="recent-activity-heading"
            className="text-base font-semibold text-[#e8eefc]"
          >
            Recent Activity
          </h2>
          <p className="text-xs text-[#8fa0c4]">
            Last 5 actions in this browser. Messages and passwords are never saved.
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3867d6]/35 bg-[#0a132e] px-3 py-1.5 text-xs font-medium text-[#8fa0c4] hover:border-[#22d3ee]/50 hover:text-[#e8eefc] transition-colors whitespace-nowrap shrink-0"
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="pt-4 text-sm text-[#8fa0c4]">
          No activity recorded yet. Actions you take in Hide, Extract, or Analyse appear here.
        </p>
      ) : (
        <ul className="divide-y divide-[#3867d6]/20 pt-1">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 py-2.5 text-sm"
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                {entry.status === 'success' ? (
                  <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#22c55e]" />
                ) : (
                  <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-red-400" />
                )}
                <span className="font-semibold text-[#e8eefc] shrink-0">
                  {ACTION_LABELS[entry.action]}
                </span>
                <span className="text-[#8fa0c4] truncate">{entry.summary}</span>
              </div>
              <div className="flex items-center gap-2 pl-6 sm:pl-0 text-xs text-[#8fa0c4] tabular-nums shrink-0">
                <span className={entry.status === 'success' ? 'text-[#22c55e]' : 'text-red-400'}>
                  {entry.status === 'success' ? 'Succeeded' : 'Failed'}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={new Date(entry.timestamp).toISOString()}>
                  {formatTime(entry.timestamp)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
