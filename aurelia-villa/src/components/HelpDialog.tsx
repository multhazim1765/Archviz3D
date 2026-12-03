import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useViewerStore } from '../store/viewerStore';

const SHORTCUTS = [
  ['1 / 2 / 3 / 4', 'Switch between Exterior, Dollhouse, Plan, and Walkthrough'],
  ['Page Up / Page Down', 'Next / Previous floor level'],
  ['L / F / R', 'Toggle Room Labels, Furniture, Auto-Rotation'],
  ['H', 'Reset to Home camera framing'],
  ['WASD / Arrows', 'Walk forward, backward, left, right in Walkthrough'],
  ['Shift', 'Sprint in Walkthrough mode'],
  ['Drag (Mouse / Touch)', 'Orbit camera or look around in Walkthrough'],
  ['Escape', 'Close dialog or exit Walkthrough mode'],
];

export const HelpDialog: React.FC = () => {
  const open = useViewerStore((s) => s.helpDialogOpen);
  const setOpen = useViewerStore((s) => s.setHelpDialogOpen);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Viewer controls and shortcuts"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-lg bg-[#131922] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#171e28] border-b border-slate-700">
          <h2 className="text-sm font-semibold text-white">VMAKITEC ArchViz 3D — Controls & Shortcuts</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label="Close help"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-2 text-xs">
          {SHORTCUTS.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-1.5 border-b border-slate-800/70">
              <kbd className="px-2 py-0.5 rounded bg-slate-800 text-[#f2b84b] font-mono text-[11px] shrink-0">
                {key}
              </kbd>
              <span className="text-slate-300 text-right">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
