import React from 'react';
import { ChevronDown } from 'lucide-react';

/** Normalize to non-empty strings */
function normalizeTests(tests) {
  if (!Array.isArray(tests)) return [];
  return tests.map((t) => String(t || '').trim()).filter(Boolean);
}

/**
 * Single line for one test; compact dropdown for multiple (matches lab tables / cards).
 */
export default function LabTestsListDropdown({
  tests,
  summaryClassName = '',
  singleClassName = 'text-sm text-slate-600 font-semibold',
  compact = false
}) {
  const list = normalizeTests(tests);
  if (list.length === 0) {
    return <span className="text-sm text-slate-400 font-semibold">—</span>;
  }
  if (list.length === 1) {
    return (
      <p className={`${singleClassName} leading-snug break-words max-w-[min(360px,100%)]`} title={list[0]}>
        {list[0]}
      </p>
    );
  }

  const first = list[0];
  const rest = list.length - 1;

  return (
    <details
      className={`group max-w-[min(400px,100%)] ${summaryClassName}`}
      onClick={(e) => e.stopPropagation()}
    >
      <summary
        className={`flex cursor-pointer list-none items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/90 px-2.5 py-2 text-left transition-colors hover:border-brand-start/35 hover:bg-white [&::-webkit-details-marker]:hidden ${
          compact ? 'py-1.5' : ''
        }`}
      >
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-[11px] font-black uppercase tracking-wide text-slate-500">
            {list.length} tests
          </span>
          <span className="mt-0.5 block text-xs font-bold text-slate-800 leading-snug line-clamp-2" title={first}>
            {first}
            <span className="text-slate-500 font-semibold"> +{rest} more</span>
          </span>
        </span>
        <ChevronDown
          size={16}
          className="shrink-0 text-brand-start transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <ul className="mt-2 space-y-1 rounded-lg border border-slate-200 bg-white py-2 px-2 shadow-sm">
        {list.map((name, i) => (
          <li
            key={`${name}-${i}`}
            className="rounded-md px-2 py-1.5 text-xs font-semibold text-slate-700 leading-snug odd:bg-slate-50/80"
          >
            {name}
          </li>
        ))}
      </ul>
    </details>
  );
}
