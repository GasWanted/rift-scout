'use client';

import { useEffect, useCallback, useRef } from 'react';

interface ShortcutHandler {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  handler: () => void;
  description: string;
  allowInInput?: boolean;
}

const shortcuts: ShortcutHandler[] = [];

export function useKeyboardShortcuts(newShortcuts?: ShortcutHandler[]) {
  const handlersRef = useRef<ShortcutHandler[]>(newShortcuts || []);
  handlersRef.current = newShortcuts || [];

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    const isInInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

    for (const shortcut of handlersRef.current) {
      if (isInInput && !shortcut.allowInInput) continue;

      const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase();
      const ctrlMatches = !!shortcut.ctrl === (event.ctrlKey || event.metaKey);
      const shiftMatches = !!shortcut.shift === event.shiftKey;
      const altMatches = !!shortcut.alt === event.altKey;

      if (keyMatches && ctrlMatches && shiftMatches && altMatches) {
        event.preventDefault();
        shortcut.handler();
        break;
      }
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

export function useGlobalShortcuts({
  onSearch,
  onClose,
  onHelp,
  onToggleFavorites,
}: {
  onSearch?: () => void;
  onClose?: () => void;
  onHelp?: () => void;
  onToggleFavorites?: () => void;
}) {
  const shortcuts: ShortcutHandler[] = [];

  if (onSearch) {
    shortcuts.push({
      key: '/',
      handler: onSearch,
      description: 'Focus search',
    });
    shortcuts.push({
      key: 'k',
      ctrl: true,
      handler: onSearch,
      description: 'Focus search',
      allowInInput: true,
    });
  }

  if (onClose) {
    shortcuts.push({
      key: 'Escape',
      handler: onClose,
      description: 'Close modal',
      allowInInput: true,
    });
  }

  if (onHelp) {
    shortcuts.push({
      key: '?',
      shift: true,
      handler: onHelp,
      description: 'Show keyboard shortcuts',
    });
  }

  if (onToggleFavorites) {
    shortcuts.push({
      key: 'f',
      ctrl: true,
      handler: onToggleFavorites,
      description: 'Toggle favorites panel',
    });
  }

  useKeyboardShortcuts(shortcuts);
}

export const KEYBOARD_SHORTCUTS = [
  { keys: ['/', 'Ctrl+K'], description: 'Focus search bar' },
  { keys: ['Esc'], description: 'Close modal or panel' },
  { keys: ['Shift+?'], description: 'Show keyboard shortcuts' },
  { keys: ['Ctrl+F'], description: 'Toggle favorites panel' },
  { keys: ['R'], description: 'Refresh game status' },
];
