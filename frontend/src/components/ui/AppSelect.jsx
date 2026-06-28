import { useState, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../utils/cn';

const AppSelect = forwardRef(({
  label,
  error,
  hint,
  options = [],
  placeholder = 'Select an option',
  className,
  value,
  onChange,
  disabled,
  name,
  searchable = false,
  required,
  ...props
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  // Filter options based on search query
  const filteredOptions = options.filter(opt =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Find selected option
  const selectedOption = options.find(opt => String(opt.value) === String(value));

  // Determine if list is large enough to search automatically
  const shouldSearch = searchable || options.length > 8;

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Reset search query and highlighted index when dropdown opens/closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setHighlightedIndex(-1);
    } else {
      // Set initial highlighted index to selected option
      const selectedIdx = options.findIndex(opt => String(opt.value) === String(value));
      setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
    }
  }, [isOpen, value, options]);

  const selectOption = (opt) => {
    if (disabled) return;
    if (onChange) {
      // Fake HTML select change event
      onChange({
        target: {
          name: name || '',
          value: opt.value
        }
      });
    }
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  // Keyboard navigation handler
  const handleKeyDown = (e) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          selectOption(filteredOptions[highlightedIndex]);
        }
        break;
      case 'Escape':
      case 'Tab':
        setIsOpen(false);
        triggerRef.current?.focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => (prev + 1) % filteredOptions.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev - 1 + filteredOptions.length) % filteredOptions.length);
        break;
      default:
        break;
    }
  };

  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    focus: () => {
      triggerRef.current?.focus();
    }
  }));

  // Option Icons helper based on labels
  const getOptionIcon = (labelString) => {
    const l = labelString.toLowerCase();
    if (l.includes('water')) return '💧';
    if (l.includes('road')) return '🛣️';
    if (l.includes('light')) return '💡';
    if (l.includes('drain')) return '🌊';
    if (l.includes('garbag') || l.includes('waste')) return '🗑️';
    if (l.includes('electr')) return '⚡';
    if (l.includes('low') || l.includes('pending')) return '🟢';
    if (l.includes('med') || l.includes('progress') || l.includes('scheduled') || l.includes('assigned')) return '🟡';
    if (l.includes('high') || l.includes('reopened')) return '🔴';
    if (l.includes('resolved') || l.includes('verified') || l.includes('verification')) return '🟢';
    return null;
  };

  return (
    <div className="space-y-1.5 w-full relative" ref={containerRef}>
      {label && (
        <label className="block text-sm font-medium text-[var(--color-text)]">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          className={cn(
            "w-full flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)] outline-none transition-all placeholder:text-[var(--color-text-muted)] focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 text-left cursor-pointer",
            disabled && "opacity-60 cursor-not-allowed bg-[var(--color-surface-muted)]",
            error && "border-red-500 focus:border-red-500 focus:ring-red-500/10",
            className
          )}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          {...props}
        >
          <span className={cn("truncate flex items-center gap-2", !selectedOption && "text-[var(--color-text-muted)]")}>
            {selectedOption ? (
              <>
                {getOptionIcon(selectedOption.label) && (
                  <span className="shrink-0">{getOptionIcon(selectedOption.label)}</span>
                )}
                <span>{selectedOption.label}</span>
              </>
            ) : (
              placeholder
            )}
          </span>
          <motion.svg
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="h-4 w-4 text-[var(--color-text-muted)] shrink-0 ml-2"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </motion.svg>
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="absolute z-50 mt-2 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-elevated)] overflow-hidden"
            >
              {shouldSearch && (
                <div className="border-b border-[var(--color-border)] p-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search options..."
                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-xs text-[var(--color-text)] outline-none focus:border-primary-500"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}

              <ul
                className="max-h-60 overflow-y-auto p-1.5 space-y-0.5 scrollbar-thin"
                role="listbox"
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-center text-[var(--color-text-muted)]">
                    No results found
                  </li>
                ) : (
                  filteredOptions.map((opt, idx) => {
                    const isSelected = String(opt.value) === String(value);
                    const isHighlighted = idx === highlightedIndex;

                    return (
                      <motion.li
                        key={opt.value}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => selectOption(opt)}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        className={cn(
                          "flex items-center justify-between rounded-lg px-3 py-2 text-sm cursor-pointer transition-colors duration-100",
                          isHighlighted && "bg-primary-50 text-primary-900 dark:bg-primary-950/40 dark:text-primary-100",
                          isSelected && "font-semibold text-primary-600 dark:text-primary-400"
                        )}
                        whileHover={{ scale: 1.01 }}
                      >
                        <span className="flex items-center gap-2 truncate">
                          {getOptionIcon(opt.label) && (
                            <span className="shrink-0">{getOptionIcon(opt.label)}</span>
                          )}
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {isSelected && (
                          <svg className="h-4 w-4 text-primary-500 shrink-0 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </motion.li>
                    );
                  })
                )}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}
      {hint && !error && <p className="text-xs text-[var(--color-text-muted)]">{hint}</p>}
    </div>
  );
});

AppSelect.displayName = 'AppSelect';

export default AppSelect;
