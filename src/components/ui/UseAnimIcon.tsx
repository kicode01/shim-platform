"use client";

import React, { useEffect, useRef } from "react";
import UseAnimations, {
  type Animation,
  type EventProps,
  type Interaction,
} from "react-useanimations";

export interface UseAnimIconProps {
  animation: Animation;
  size?: number;
  interaction?: Interaction;
  active?: boolean;
  strokeColor?: string;
  fillColor?: string;
  /**
   * Matches the surface behind icons that use white knockout strokes
   * (e.g. `#FFFFFF`, `#F8F5F1`, `#120E0C`, `#B55228`).
   */
  knockoutColor?: string;
  speed?: number;
  loop?: boolean | number;
  autoplay?: boolean;
  className?: string;
  /**
   * When true (default) and interaction is hover-based, hovering anywhere on
   * the nearest ancestor button/link/interactive element triggers the icon.
   */
  triggerOnParentHover?: boolean;
}

const HOVER_INTERACTIONS: ReadonlySet<Interaction | undefined> = new Set([
  "hover",
  "hover-loop",
  "hover-replay",
]);

export function UseAnimIcon({
  animation,
  size = 18,
  interaction,
  active,
  strokeColor = "currentColor",
  fillColor,
  knockoutColor,
  speed = 1.15,
  loop,
  autoplay,
  className = "",
  triggerOnParentHover = true,
}: UseAnimIconProps) {
  const hostRef = useRef<HTMLSpanElement | null>(null);
  const eventPropsRef = useRef<EventProps | null>(null);
  const resolvedInteraction = interaction ?? animation.interaction ?? "hover-replay";

  useEffect(() => {
    if (!triggerOnParentHover || !HOVER_INTERACTIONS.has(resolvedInteraction)) return;
    const host = hostRef.current;
    if (!host) return;
    const trigger = host.closest(
      'button, a, [role="button"], [role="menuitem"], [data-ua-trigger]'
    );
    if (!trigger) return;

    const syntheticEvent = {
      defaultPrevented: false,
      currentTarget: host,
    } as unknown as React.MouseEvent<HTMLElement>;

    const onEnter = () => {
      eventPropsRef.current?.onMouseEnter(syntheticEvent);
    };
    const onLeave = () => {
      eventPropsRef.current?.onMouseLeave(syntheticEvent);
    };

    trigger.addEventListener("mouseenter", onEnter);
    trigger.addEventListener("mouseleave", onLeave);
    return () => {
      trigger.removeEventListener("mouseenter", onEnter);
      trigger.removeEventListener("mouseleave", onLeave);
    };
  }, [triggerOnParentHover, resolvedInteraction]);

  const customStyle: React.CSSProperties & Record<string, string | number | undefined> = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    lineHeight: 0,
    ...(knockoutColor ? { "--ua-knockout": knockoutColor } : {}),
  };

  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 align-middle ${className}`}
      style={customStyle}
    >
      <UseAnimations
        animation={animation}
        size={size}
        interaction={resolvedInteraction}
        active={active}
        strokeColor={strokeColor}
        fillColor={fillColor}
        speed={speed}
        loop={loop}
        autoplay={autoplay}
        render={(eventProps, animationProps) => {
          eventPropsRef.current = eventProps;
          return (
            <span
              {...animationProps}
              {...eventProps}
              style={{
                ...animationProps.style,
                ...(knockoutColor
                  ? ({ "--ua-knockout": knockoutColor } as React.CSSProperties)
                  : {}),
              }}
            />
          );
        }}
      />
    </span>
  );
}
