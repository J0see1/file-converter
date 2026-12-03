/**
 * DesktopIcons.tsx — Windows XP style desktop shortcut icons pinned on the left rail.
 * Idle on the starter screen; the icon for the currently open function stays highlighted as active.
 */

import wordIcon from '../assets/word.png';
import jpegIcon from '../assets/jpeg.png';
import type { ConversionType } from '../services/api';

interface DesktopIconsProps {
  activeWindow: ConversionType | null;
  onOpenWindow: (type: ConversionType) => void;
}

const SHORTCUTS: { id: ConversionType; label: string; icon: string; alt: string }[] = [
  { id: 'word',  label: 'PDF to DOCs',   icon: wordIcon, alt: 'PDF to DOCs'   },
  { id: 'image', label: 'PDF to Images', icon: jpegIcon, alt: 'PDF to Images' },
];

export default function DesktopIcons({
  activeWindow,
  onOpenWindow,
}: DesktopIconsProps) {
  return (
    <nav className="xp-desktop-icons" aria-label="Desktop shortcuts">
      {SHORTCUTS.map((item) => {
        const isActive = activeWindow === item.id;
        return (
          <button
            key={item.id}
            id={`desktop-icon-${item.id}`}
            type="button"
            className={`xp-desktop-icon${isActive ? ' active' : ''}`}
            aria-pressed={isActive}
            onClick={(e) => {
              e.stopPropagation();
              onOpenWindow(item.id);
            }}
          >
            <span className="xp-desktop-icon-wrap" aria-hidden="true">
              <img src={item.icon} alt={item.alt} className="xp-desktop-icon-img" />
              <span className="xp-shortcut-badge">↗</span>
            </span>
            <span className="xp-desktop-icon-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
