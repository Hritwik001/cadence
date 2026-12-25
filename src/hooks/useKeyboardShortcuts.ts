import { useEffect } from 'react';
import type React from 'react';
import { useIssueStore } from '../store/useIssueStore';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return target.isContentEditable;
}

export function useKeyboardShortcuts(
  searchInputRef: React.RefObject<HTMLInputElement | null>,
): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key;
      const lowerKey = key.toLowerCase();

      // 1. Cmd+K / Ctrl+K opens or closes Command Palette globally
      if ((event.metaKey || event.ctrlKey) && lowerKey === 'k') {
        event.preventDefault();
        const state = useIssueStore.getState();
        state.setCommandPaletteOpen(!state.isCommandPaletteOpen);
        return;
      }

      // 2. Escape blurs search input or closes active overlays cleanly
      if (key === 'Escape') {
        const state = useIssueStore.getState();
        if (state.isCommandPaletteOpen) {
          state.setCommandPaletteOpen(false);
          return;
        }
        if (state.isCreateModalOpen) {
          state.setCreateModalOpen(false);
          return;
        }
        if (state.selectedIssueId) {
          state.selectIssue(null);
          return;
        }
        if (
          document.activeElement instanceof HTMLElement &&
          document.activeElement === searchInputRef.current
        ) {
          document.activeElement.blur();
        }
        return;
      }

      if (
        isEditableElement(event.target) ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      const state = useIssueStore.getState();
      if (state.isCommandPaletteOpen || state.isCreateModalOpen) {
        return;
      }

      if (key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (lowerKey === 'b') {
        event.preventDefault();
        state.setViewMode('board');
      } else if (lowerKey === 't') {
        event.preventDefault();
        state.setViewMode('table');
      } else if (lowerKey === 'c') {
        event.preventDefault();
        state.setCreateModalOpen(true);
      } else if (key === '[') {
        event.preventDefault();
        state.toggleSidebar();
      } else if (key === '1') {
        event.preventDefault();
        state.setActivePage('workboard');
      } else if (key === '2') {
        event.preventDefault();
        state.setActivePage('my_issues');
      } else if (key === '3') {
        event.preventDefault();
        state.setActivePage('triage');
      } else if (key === '4') {
        event.preventDefault();
        state.setActivePage('insights');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [searchInputRef]);
}
