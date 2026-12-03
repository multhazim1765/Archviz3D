import React, { useRef, useState } from 'react';
import { LogOut, Zap } from 'lucide-react';
import { useViewerStore } from '../store/viewerStore';

export const MobileJoystick: React.FC = () => {
  const viewMode = useViewerStore((s) => s.viewMode);
  const setViewMode = useViewerStore((s) => s.setViewMode);
  const setJoystickInput = useViewerStore((s) => s.setJoystickInput);
  const sprint = useViewerStore((s) => s.walkthrough.sprint);
  const setSprint = useViewerStore((s) => s.setSprint);

  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const activePointerId = useRef<number | null>(null);

  if (viewMode !== 'walkthrough') return null;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnob([dx, dy]);
    setJoystickInput(-dy / maxR, dx / maxR);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnob([0, 0]);
    setJoystickInput(0, 0);
  };

  return (
    <div className="fixed bottom-5 left-4 right-4 z-30 flex items-end justify-between pointer-events-none">
      {/* Touch Movement Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          activePointerId.current = e.pointerId;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#131922]/80 border-2 border-slate-600/80 backdrop-blur-md flex items-center justify-center touch-none shadow-xl"
        aria-label="Walkthrough movement joystick"
      >
        <div
          className="w-11 h-11 rounded-full bg-[#f2b84b] shadow-md transition-transform duration-75"
          style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }}
        />
      </div>

      {/* Desktop hint + Sprint + Exit Walkthrough */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="hidden md:block px-3 py-1.5 rounded-lg bg-[#131922]/85 border border-slate-700 text-[11px] text-slate-300 backdrop-blur-md">
          WASD / Arrows to move · Drag to look · Shift to sprint · Esc to exit
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSprint(!sprint)}
            className={`min-h-[44px] px-3.5 rounded-xl font-medium text-xs flex items-center gap-1.5 border shadow-lg transition-colors ${
              sprint
                ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                : 'bg-[#131922]/90 text-slate-200 border-slate-600 hover:border-[#f2b84b]'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Sprint</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('exterior')}
            className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg"
          >
            <LogOut className="w-4 h-4" />
            <span>Exit Walkthrough</span>
          </button>
        </div>
      </div>
    </div>
  );
};
