import React from 'react';
import { useViewerStore } from '../store/viewerStore';

export const TopBanners: React.FC = () => {
  const setPromptDialogOpen = useViewerStore((s) => s.setPromptDialogOpen);

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      {/* TOP BAR 1: VMAKITEC ArchViz 3D */}
      <div className="h-[34px] bg-[#0d1117] border-b border-slate-800/70 flex items-center justify-center px-4">
        <a
          href="https://archviz.vmakitec.tech"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-slate-300 hover:text-white transition-colors"
        >
          VMAKITEC Services and Tech Solutions · archviz.vmakitec.tech
        </a>
      </div>

      {/* TOP BAR 2: Product title & See the prompt */}
      <div className="h-[68px] bg-[#171e28] border-b border-slate-700/70 flex items-center justify-between px-4 md:px-6 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-lg font-bold tracking-tight text-white">VMAKITEC ArchViz 3D</span>
          <span className="hidden sm:inline-block text-xs text-slate-400 border-l border-slate-700 pl-3 truncate">
            The Aurelia Villa (VMK-VILLA-001)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPromptDialogOpen(true)}
          className="min-h-[44px] px-4 md:px-5 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] active:bg-[#d99b2c] text-[#0d1117] font-semibold text-sm transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-[#f2b84b] focus:ring-offset-2 focus:ring-offset-[#171e28]"
        >
          See the prompt
        </button>
      </div>
    </header>
  );
};
