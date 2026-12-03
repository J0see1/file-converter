/**
 * Taskbar.tsx — Windows XP style taskbar fixed at the bottom of the screen.
 * Includes the Start Menu popup, active window button, and live system tray clock.
 */

import { useState, useEffect, useRef } from 'react';
import windowsLogo from '../assets/windows-logo.png';
import wordIcon from '../assets/word.png';
import jpegIcon from '../assets/jpeg.png';
import type { ConversionType } from '../services/api';

interface TaskbarProps {
  /** Label shown on the active window task button, or null when on the desktop starter screen */
  activeWindowLabel: string | null;
  onOpenWindow: (type: ConversionType) => void;
  onCloseWindow: () => void;
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function Taskbar({
  activeWindowLabel,
  onOpenWindow,
  onCloseWindow,
}: TaskbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [clockText, setClockText] = useState(() => formatClock(new Date()));
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => setClockText(formatClock(new Date())), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  function handleSelectApp(type: ConversionType) {
    setMenuOpen(false);
    onOpenWindow(type);
  }

  return (
    <div className="xp-taskbar" role="navigation" aria-label="Taskbar">
      <div className="xp-taskbar-left" ref={menuContainerRef}>
        {/* ── Start / Menu popup ── */}
        {menuOpen && (
          <div className="xp-start-menu" role="menu" aria-label="Applications menu">
            <div className="xp-start-menu-header">
              <span>Conversion</span>
            </div>
            <div className="xp-start-menu-items">
              <button
                type="button"
                role="menuitem"
                className="xp-start-menu-item"
                onClick={() => handleSelectApp('word')}
              >
                <img src={wordIcon} alt="" className="xp-start-menu-icon" aria-hidden="true" />
                <span>PDF to DOCs</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="xp-start-menu-item"
                onClick={() => handleSelectApp('image')}
              >
                <img src={jpegIcon} alt="" className="xp-start-menu-icon" aria-hidden="true" />
                <span>PDF to Images</span>
              </button>
              {activeWindowLabel && (
                <>
                  <div className="xp-start-menu-divider" role="separator" />
                  <button
                    type="button"
                    role="menuitem"
                    className="xp-start-menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onCloseWindow();
                    }}
                  >
                    <span className="xp-start-menu-close-glyph" aria-hidden="true">×</span>
                    <span>Close Window</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Start / Menu button ── */}
        <button
          type="button"
          className={`xp-start-btn${menuOpen ? ' open' : ''}`}
          aria-label="Menu"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <img
            src={windowsLogo}
            alt=""
            className="xp-start-logo"
            aria-hidden="true"
          />
          <span>Menu</span>
        </button>

        {/* ── Separator ── */}
        <div className="xp-taskbar-sep" aria-hidden="true" />

        {/* ── Active window task button (hidden on Starter desktop) ── */}
        {activeWindowLabel && (
          <button
            type="button"
            className="xp-task-btn active"
            aria-current="page"
            title={activeWindowLabel}
          >
            <span className="xp-task-thumb" aria-hidden="true" />
            <span>{activeWindowLabel}</span>
          </button>
        )}
      </div>

      {/* ── Classic XP System Tray Clock ── */}
      <div className="xp-tray-clock" aria-label="Current time">
        {clockText}
      </div>
    </div>
  );
}
