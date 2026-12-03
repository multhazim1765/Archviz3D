import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { useViewerStore } from '../store/viewerStore';
import { PUBLIC_RECREATION_PROMPT } from '../data/promptText';

export const PromptDialog: React.FC = () => {
  const open = useViewerStore((s) => s.promptDialogOpen);
  const setOpen = useViewerStore((s) => s.setPromptDialogOpen);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const copyBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  useEffect(() => {
    if (open) {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
      setCopyStatus('idle');
      requestAnimationFrame(() => {
        copyBtnRef.current?.focus();
      });
    } else if (lastFocusedRef.current) {
      lastFocusedRef.current.focus();
      lastFocusedRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(PUBLIC_RECREATION_PROMPT);
        setCopyStatus('copied');
        return;
      }
      // Fallback for non-HTTPS contexts
      const ta = document.createElement('textarea');
      ta.value = PUBLIC_RECREATION_PROMPT;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      setCopyStatus(ok ? 'copied' : 'error');
    } catch {
      setCopyStatus('error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-[900px] max-h-[88dvh] bg-[#131922] border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header with Copy prompt and Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#171e28] border-b border-slate-700">
          <div>
            <h2 id="prompt-dialog-title" className="text-base font-semibold text-white">
              The Aurelia Villa — Public Recreation Prompt
            </h2>
            <p className="text-xs text-slate-400">
              Use this prompt to recreate The Aurelia Villa or adapt the engine for a custom property.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              ref={copyBtnRef}
              type="button"
              onClick={handleCopy}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-semibold text-xs flex items-center gap-1.5 transition-colors"
            >
              {copyStatus === 'copied' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>
                {copyStatus === 'copied'
                  ? 'Copied!'
                  : copyStatus === 'error'
                  ? 'Copy failed'
                  : 'Copy prompt'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-[40px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 border border-slate-600"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Status banner for copy feedback */}
        {copyStatus !== 'idle' && (
          <div
            role="status"
            className={`px-4 py-1.5 text-xs font-medium ${
              copyStatus === 'copied' ? 'bg-emerald-950/80 text-emerald-300' : 'bg-rose-950/80 text-rose-300'
            }`}
          >
            {copyStatus === 'copied'
              ? 'Prompt copied to clipboard.'
              : 'Clipboard access blocked by browser; please select and copy the text below manually.'}
          </div>
        )}

        {/* Selectable readonly textarea */}
        <div className="flex-1 p-4 overflow-y-auto">
          <textarea
            readOnly
            value={PUBLIC_RECREATION_PROMPT}
            aria-label="Recreation prompt text"
            className="w-full h-[46dvh] min-h-[260px] bg-[#0d1117] text-slate-200 font-mono text-xs leading-relaxed p-4 rounded-xl border border-slate-700 focus:outline-none focus:border-[#f2b84b] resize-none select-text"
          />
        </div>

        {/* Footer links (only for existing bundled files) */}
        <div className="px-4 py-3 bg-[#171e28] border-t border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="./projects/aurelia-villa/house-config.json"
              download="aurelia-villa-house-config.json"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600"
            >
              <Download className="w-3.5 h-3.5 text-[#f2b84b]" />
              <span>Download house config</span>
            </a>
            <a
              href="./prompt.txt"
              download="prompt.txt"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600"
            >
              <Download className="w-3.5 h-3.5 text-[#f2b84b]" />
              <span>Download prompt.txt</span>
            </a>
          </div>
          <a
            href="https://archviz.vmakitec.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#f2b84b] hover:underline font-medium"
          >
            <span>archviz.vmakitec.tech</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
