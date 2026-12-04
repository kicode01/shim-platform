"use client";

import React, { useState, useRef, useEffect, useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Check, Loader2 } from "lucide-react";
import { EASE_OUT } from "@/lib/motion";

export type Option = {
  value: string;
  label: string;
  icon?: React.ReactNode;
  isGroupLabel?: boolean;
};

interface SelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  dropdownClassName?: string;
  isLoading?: boolean;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  emptyMessage?: string;
}

export function Select({
  options,
  value,
  onChange,
  placeholder = "Select an option",
  className = "",
  triggerClassName = "",
  dropdownClassName = "min-w-[200px]",
  isLoading = false,
  disabled = false,
  id,
  ariaLabel,
  emptyMessage = "No options available",
}: SelectProps) {
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({
    position: "fixed",
    top: -9999,
    left: -9999,
  });

  const selectableOptions = options.filter((opt) => !opt.isGroupLabel);
  const selectedOption = selectableOptions.find((opt) => opt.value === value);

  const updatePosition = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const openUpwards = spaceBelow < 250 && spaceAbove > spaceBelow;
      const maxWidth = Math.min(window.innerWidth - 16, Math.max(rect.width, 200));
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - maxWidth - 8));

      setDropdownStyle({
        position: "fixed",
        top: openUpwards ? "auto" : rect.bottom + 4,
        bottom: openUpwards ? window.innerHeight - rect.top + 4 : "auto",
        left,
        minWidth: rect.width,
        maxWidth: Math.min(window.innerWidth - 16, Math.max(rect.width, 320)),
        zIndex: 9999,
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      const currentIdx = selectableOptions.findIndex((o) => o.value === value);
      setActiveIndex(currentIdx >= 0 ? currentIdx : 0);
      window.addEventListener("scroll", updatePosition, true);
      window.addEventListener("resize", updatePosition);
      return () => {
        window.removeEventListener("scroll", updatePosition, true);
        window.removeEventListener("resize", updatePosition);
      };
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(target))
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (isLoading) return;
    if (e.key === "Escape") {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (selectableOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % selectableOptions.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (selectableOptions.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? selectableOptions.length - 1 : prev - 1));
      }
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      if (isOpen && activeIndex >= 0 && selectableOptions[activeIndex]) {
        e.preventDefault();
        onChange(selectableOptions[activeIndex].value);
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
  };

  let selectableCursor = -1;

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => {
          if (!isLoading && !disabled) setIsOpen(!isOpen);
        }}
        onKeyDown={handleKeyDown}
        disabled={isLoading || disabled}
        className={`w-full flex items-center justify-between gap-3 px-3 py-2 bg-white border border-espresso-900/15 text-ink-900 hover:bg-parchment-50 rounded-xl font-medium text-sm transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/30 focus-visible:border-copper-600 h-9 disabled:bg-parchment-100 disabled:opacity-65 disabled:cursor-not-allowed ${triggerClassName}`}
      >
        <span className={`flex items-center gap-2 truncate ${selectedOption ? "text-ink-900" : "text-ink-400"}`}>
          {selectedOption?.icon}
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        {isLoading ? (
          <Loader2 size={16} className="text-ink-400 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`text-ink-400 transition-transform duration-200 shrink-0 ${isOpen ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {isMounted &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={dropdownRef}
                id={listboxId}
                role="listbox"
                initial={{ opacity: 0, y: dropdownStyle.bottom !== "auto" ? 4 : -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: dropdownStyle.bottom !== "auto" ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                className={`bg-white border border-espresso-900/15 rounded-xl overflow-hidden py-1 overscroll-contain ${dropdownClassName}`}
                style={{
                  ...dropdownStyle,
                  transformOrigin: dropdownStyle.bottom !== "auto" ? "bottom" : "top",
                  boxShadow: "0 8px 28px rgba(26, 21, 18, 0.12), 0 1px 4px rgba(26, 21, 18, 0.04)",
                }}
              >
                <div className="max-h-[220px] overflow-y-auto p-1 space-y-0.5 custom-scrollbar">
                  {selectableOptions.length === 0 ? (
                    <div className="px-3 py-2.5 text-xs text-ink-400 text-center">
                      {emptyMessage}
                    </div>
                  ) : (
                    options.map((option) => {
                      if (option.isGroupLabel) {
                        return (
                          <div
                            key={option.value}
                            role="presentation"
                            className="px-2.5 py-1.5 mt-1 text-[11px] font-bold tracking-wider text-ink-400 uppercase select-none first:mt-0"
                          >
                            {option.label}
                          </div>
                        );
                      }
                      selectableCursor += 1;
                      const currentSelectableIdx = selectableCursor;
                      const isSelected = value === option.value;
                      const isHighlighted = activeIndex === currentSelectableIdx;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setActiveIndex(currentSelectableIdx)}
                          onClick={() => {
                            onChange(option.value);
                            setIsOpen(false);
                            triggerRef.current?.focus();
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-sm text-left transition-colors rounded-lg ${
                            isSelected
                              ? "bg-copper-50 text-copper-700 font-medium"
                              : isHighlighted
                                ? "bg-parchment-100 text-ink-900"
                                : "hover:bg-parchment-50 text-ink-700"
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            {option.icon}
                            <span className="truncate">{option.label}</span>
                          </span>
                          {isSelected && (
                            <Check size={14} className="text-copper-600 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
