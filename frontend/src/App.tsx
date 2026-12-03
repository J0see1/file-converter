import { useState, useEffect } from 'react';
import bgImage from './assets/background.png';
import DesktopIcons from './components/DesktopIcons';
import ConversionPage from './components/ConversionPage';
import Taskbar from './components/Taskbar';
import { checkHealth, type ConversionType } from './services/api';
import './index.css';

const WINDOW_TITLE: Record<ConversionType, string> = {
  word:  'PDF to DOCs',
  image: 'PDF to Images',
};

export default function App() {
  const [activeWindow, setActiveWindow] = useState<ConversionType | null>(null);
  const [serviceReady, setServiceReady] = useState(false);
  const [hasCheckedOnce, setHasCheckedOnce] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      const ok = await checkHealth();
      if (!cancelled) {
        setServiceReady(ok);
        setHasCheckedOnce(true);
      }
    }
    poll();
    const id = setInterval(poll, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!activeWindow) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setActiveWindow(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeWindow]);

  function openWindow(type: ConversionType) {
    setActiveWindow(type);
  }

  function closeWindow() {
    setActiveWindow(null);
  }

  return (
    <div className="xp-root">
      <div
        className="xp-desktop"
        style={{ backgroundImage: `url(${bgImage})` }}
      >
        {/* ── Left-rail desktop shortcut icons ── */}
        <DesktopIcons
          activeWindow={activeWindow}
          onOpenWindow={openWindow}
        />

        {/* ── Floating modal window (opens when an icon is launched) ── */}
        {activeWindow && (
          <div
            className="xp-window"
            role="dialog"
            aria-modal="false"
            aria-label={WINDOW_TITLE[activeWindow]}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Titlebar: window title on left, red XP × close button on right */}
            <div className="xp-titlebar">
              <span className="xp-title-text">{WINDOW_TITLE[activeWindow]}</span>
              <button
                type="button"
                className="xp-close-btn"
                onClick={closeWindow}
                aria-label="Close window"
                title="Close"
              >
                ×
              </button>
            </div>

            {/* Modal content */}
            <div className="xp-content">
              <ConversionPage
                key={activeWindow}
                type={activeWindow}
                serviceReady={serviceReady}
                showStartingBanner={hasCheckedOnce && !serviceReady}
              />
            </div>
          </div>
        )}
      </div>

      <Taskbar
        activeWindowLabel={activeWindow ? WINDOW_TITLE[activeWindow] : null}
        onOpenWindow={openWindow}
        onCloseWindow={closeWindow}
      />
    </div>
  );
}
