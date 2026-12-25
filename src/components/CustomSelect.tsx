import { type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
  dotColor?: string;
  badge?: string;
}

type SelectVariant = 'field' | 'toolbar' | 'pill' | 'compact' | 'footer';

interface CustomSelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  variant?: SelectVariant;
  align?: 'left' | 'right';
  disabled?: boolean;
  className?: string;
  menuMinWidth?: number;
  leadingIcon?: ReactNode;
}

export function CustomSelect<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = 'Seleccionar...',
  ariaLabel,
  variant = 'field',
  align = 'left',
  disabled = false,
  className = '',
  menuMinWidth,
  leadingIcon,
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
    maxHeight: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listboxId = useId();

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const spaceBelow = vh - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;

    const estimatedMenuHeight = Math.min(280, options.length * 42 + 12);
    const openUpward = spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow;
    const availableHeight = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(280, availableHeight));

    const width = Math.min(
      vw - 16,
      Math.max(rect.width, menuMinWidth ?? (variant === 'pill' || variant === 'toolbar' ? 188 : 196))
    );

    let left = align === 'right' ? rect.right - width : rect.left;
    if (left + width > vw - 8) left = vw - width - 8;
    if (left < 8) left = 8;

    const top = openUpward ? rect.top - gap : rect.bottom + gap;
    setCoords({ top, left, width, openUpward, maxHeight });
  }, [align, menuMinWidth, options.length, variant]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, selectedIndex, updatePosition]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent | TouchEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }

    function handleScrollOrResize() {
      updatePosition();
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIndex]);

  function handleSelect(val: T) {
    onChange(val);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;

    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((idx) => (idx + 1) % Math.max(1, options.length));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((idx) => (idx - 1 + options.length) % Math.max(1, options.length));
        break;
      case 'Home':
        e.preventDefault();
        setHighlightedIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setHighlightedIndex(Math.max(0, options.length - 1));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (highlightedIndex >= 0 && options[highlightedIndex]) {
          handleSelect(options[highlightedIndex].value);
        }
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  }

  const variantClasses: Record<SelectVariant, string> = {
    field:
      'w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white hover:border-slate-300 dark:hover:border-slate-600',
    compact:
      'w-full px-2.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white hover:border-slate-300 dark:hover:border-slate-600',
    toolbar:
      'h-[38px] px-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/90',
    footer:
      'h-8 px-2.5 rounded-lg bg-white/80 dark:bg-[#13161E] border border-slate-200/80 dark:border-slate-800/90 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white',
    pill:
      'px-3.5 py-1.5 rounded-full bg-slate-200/75 dark:bg-slate-800/90 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700/90',
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        className={`inline-flex items-center justify-between gap-2 transition-all whitespace-nowrap cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:focus-visible:ring-white/25 disabled:opacity-50 disabled:cursor-not-allowed ${
          variantClasses[variant]
        } ${
          open
            ? 'ring-2 ring-slate-900/15 dark:ring-white/20 border-slate-400 dark:border-slate-500'
            : ''
        } ${className}`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 flex-1 text-left">
          {leadingIcon && (
            <span className="shrink-0 text-slate-400 dark:text-slate-500 inline-flex items-center" aria-hidden="true">
              {leadingIcon}
            </span>
          )}
          {selected?.dotColor && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/15"
              style={{ backgroundColor: selected.dotColor }}
              aria-hidden="true"
            />
          )}
          <span className="truncate">
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-slate-700 dark:text-slate-300' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: coords.openUpward ? undefined : coords.top,
              bottom: coords.openUpward ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
              zIndex: 80,
            }}
            className="overflow-y-auto p-1.5 rounded-2xl bg-white dark:bg-[#171B24] border border-slate-200/90 dark:border-slate-700/90 shadow-xl shadow-slate-950/12 dark:shadow-black/50 backdrop-blur-md"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    // Prevent trigger blur race before click registers
                    e.preventDefault();
                  }}
                  onClick={() => handleSelect(opt.value)}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900/6 dark:bg-white/10 text-slate-900 dark:text-white'
                      : isHighlighted
                        ? 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {opt.dotColor && (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/15"
                        style={{ backgroundColor: opt.dotColor }}
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[13px] leading-snug truncate ${
                          isSelected ? 'font-semibold' : 'font-medium'
                        }`}
                      >
                        {opt.label}
                      </p>
                      {opt.hint && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate mt-0.5">
                          {opt.hint}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {opt.badge && (
                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5 text-slate-900 dark:text-white stroke-[2.5]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
