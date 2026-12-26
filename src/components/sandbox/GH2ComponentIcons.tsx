"use client";

import React from "react";
import type { GH2NodeKind } from "@/lib/gh2-graph-engine";

export function GH2ComponentIcon({
  kind,
  className = "h-5 w-5",
}: {
  kind: GH2NodeKind;
  className?: string;
}) {
  switch (kind) {
    case "number-slider":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <line
            x1="3.5"
            y1="12"
            x2="20.5"
            y2="12"
            stroke="#141517"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <line
            x1="3.5"
            y1="12"
            x2="14.5"
            y2="12"
            stroke="#059669"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle
            cx="15"
            cy="12"
            r="3.2"
            fill="#059669"
            stroke="#141517"
            strokeWidth="1.45"
          />
        </svg>
      );
    case "value":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4"
            y="5"
            width="16"
            height="14"
            rx="4"
            fill="#059669"
            fillOpacity="0.08"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <path
            d="M8.2 9.2L12 15L15.8 9.2"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "panel":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="16"
            height="16"
            rx="3.2"
            fill="#FDE68A"
            fillOpacity="0.45"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <line
            x1="7.5"
            y1="8.8"
            x2="16.5"
            y2="8.8"
            stroke="#141517"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <line
            x1="7.5"
            y1="12.2"
            x2="14.5"
            y2="12.2"
            stroke="#141517"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <line
            x1="7.5"
            y1="15.6"
            x2="12"
            y2="15.6"
            stroke="#059669"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "tower-gen":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4.5"
            y="16"
            width="15"
            height="3.4"
            rx="1"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <rect
            x="6"
            y="10.3"
            width="12"
            height="3.4"
            rx="1"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <rect
            x="7.8"
            y="4.6"
            width="8.4"
            height="3.4"
            rx="1"
            fill="#059669"
            fillOpacity="0.24"
            stroke="#059669"
            strokeWidth="1.45"
          />
        </svg>
      );
    case "assign-meta":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M11.2 4.2C13.3 4.2 14.5 6.4 15.1 9C15.8 12.1 14.3 17.4 11.2 17.4C8.1 17.4 6.6 12.1 7.3 9C7.9 6.4 9.1 4.2 11.2 4.2Z"
            fill="#059669"
            fillOpacity="0.18"
            stroke="#059669"
            strokeWidth="1.45"
          />
          <path
            d="M15.2 17.5H20M17.6 15.1V19.9"
            stroke="#141517"
            strokeWidth="1.55"
            strokeLinecap="round"
          />
        </svg>
      );
    case "extract-meta":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M9.6 4.5C11.6 4.5 12.7 6.6 13.3 9.1C13.9 12.1 12.5 17 9.6 17C6.7 17 5.3 12.1 5.9 9.1C6.5 6.6 7.6 4.5 9.6 4.5Z"
            fill="#141517"
            fillOpacity="0.06"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <path
            d="M14.2 12H20.2M17.6 9.3L20.3 12L17.6 14.7"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "dispatch-meta":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3.5 12H9.8L15 6.8H19.5M9.8 12L15 17.2H19.5"
            stroke="#141517"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19.5" cy="6.8" r="2" fill="#059669" />
          <circle cx="19.5" cy="17.2" r="2" fill="#D97706" />
        </svg>
      );
    case "display-rule":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3 12C5.4 7.6 8.4 6 12 6C15.6 6 18.6 7.6 21 12C18.6 16.4 15.6 18 12 18C8.4 18 5.4 16.4 3 12Z"
            fill="#059669"
            fillOpacity="0.08"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <circle cx="12" cy="12" r="3" fill="#059669" />
        </svg>
      );
    case "dot-from-meta":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="10.5" rx="5.25" fill="#141517" />
          <circle cx="8.2" cy="10.25" r="1.65" fill="#10B981" />
          <line
            x1="11.5"
            y1="10.25"
            x2="16.8"
            y2="10.25"
            stroke="#F4F3EE"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M12 15.5V20"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
        </svg>
      );
    case "shout":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="7.5" cy="12" r="3.2" fill="#059669" stroke="#141517" strokeWidth="1.35" />
          <path
            d="M12.8 7.8A6 6 0 0 1 12.8 16.2M16.2 5A9.5 9.5 0 0 1 16.2 19"
            stroke="#059669"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case "listen":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M7.8 5A9.5 9.5 0 0 0 7.8 19M11.2 7.8A6 6 0 0 0 11.2 16.2"
            stroke="#059669"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle
            cx="16.5"
            cy="12"
            r="3.2"
            fill="#059669"
            fillOpacity="0.14"
            stroke="#141517"
            strokeWidth="1.45"
          />
        </svg>
      );
  }
}
