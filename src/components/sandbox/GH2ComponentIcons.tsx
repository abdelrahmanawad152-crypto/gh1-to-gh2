"use client";

import React from "react";
import type { GH2NodeKind, GH2RibbonTab } from "@/lib/gh2-graph-engine";

export function GH2TabCategoryIcon({
  tab,
  className = "h-4 w-4",
}: {
  tab: GH2RibbonTab;
  className?: string;
}) {
  switch (tab) {
    case "Params":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon
            points="12,3.5 19.5,7.8 19.5,16.2 12,20.5 4.5,16.2 4.5,7.8"
            fill="#141517"
            fillOpacity="0.06"
            stroke="#2C3038"
            strokeWidth="1.45"
          />
          <circle cx="12" cy="12" r="2.6" fill="#059669" />
        </svg>
      );
    case "Maths":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 17C7.5 17 8.5 7 12 7C15.5 7 16.5 17 19 17"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path
            d="M4.5 12H19.5"
            stroke="#2C3038"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
        </svg>
      );
    case "Sets":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="6.5" cy="7" r="2.1" fill="#2C3038" />
          <circle cx="6.5" cy="12" r="2.1" fill="#059669" />
          <circle cx="6.5" cy="17" r="2.1" fill="#2C3038" />
          <path
            d="M11 7H19M11 12H19M11 17H17"
            stroke="#2C3038"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "Vector":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="6" cy="18" r="2.2" fill="#2C3038" />
          <path
            d="M7.5 16.5L18.5 5.5M13.5 5.5H18.5V10.5"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "Curve":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4.5 17.5C6.5 6.5 17.5 17.5 19.5 6.5"
            stroke="#2C3038"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="4.5" cy="17.5" r="2" fill="#059669" />
          <circle cx="19.5" cy="6.5" r="2" fill="#059669" />
        </svg>
      );
    case "Surface":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4.5 8.5C9 5 15 11.5 19.5 7.5V16C15 19.5 9 13 4.5 16.5Z"
            fill="#059669"
            fillOpacity="0.14"
            stroke="#2C3038"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path d="M12 7.2V15.8" stroke="#059669" strokeWidth="1.2" />
        </svg>
      );
    case "Mesh":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon
            points="12,4 20,9.5 16.8,19 7.2,19 4,9.5"
            fill="#059669"
            fillOpacity="0.12"
            stroke="#2C3038"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M12 4L12 12M4 9.5L12 12M20 9.5L12 12M7.2 19L12 12M16.8 19L12 12"
            stroke="#059669"
            strokeWidth="1.2"
          />
        </svg>
      );
    case "Transform":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4.5"
            y="10.5"
            width="8"
            height="8"
            rx="1.5"
            stroke="#8A8D96"
            strokeDasharray="2 2"
            strokeWidth="1.35"
          />
          <rect
            x="11"
            y="4.5"
            width="8.5"
            height="8.5"
            rx="1.5"
            fill="#059669"
            fillOpacity="0.16"
            stroke="#059669"
            strokeWidth="1.45"
          />
        </svg>
      );
    case "Meta":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 4.2C14.2 4.2 15.5 6.5 16.1 9.2C16.8 12.4 15.2 18.2 12 18.2C8.8 18.2 7.2 12.4 7.9 9.2C8.5 6.5 9.8 4.2 12 4.2Z"
            fill="#059669"
            fillOpacity="0.18"
            stroke="#059669"
            strokeWidth="1.45"
          />
          <text
            x="12"
            y="14"
            textAnchor="middle"
            fontSize="8"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill="#141517"
          >
            #
          </text>
        </svg>
      );
    case "Display":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3 12C5.4 7.6 8.4 6 12 6C15.6 6 18.6 7.6 21 12C18.6 16.4 15.6 18 12 18C8.4 18 5.4 16.4 3 12Z"
            fill="#059669"
            fillOpacity="0.1"
            stroke="#2C3038"
            strokeWidth="1.45"
          />
          <circle cx="12" cy="12" r="2.8" fill="#059669" />
        </svg>
      );
    case "Flow":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M16.5 7.5A5.8 5.8 0 1 0 17.2 15.5"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path
            d="M14 5.5L17.5 7.6L14.8 10.2"
            stroke="#2C3038"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function GH2ComponentIcon({
  kind,
  tab,
  className = "h-5 w-5",
}: {
  kind: GH2NodeKind;
  tab?: GH2RibbonTab;
  className?: string;
}) {
  if (kind === "official-spec") {
    return <GH2TabCategoryIcon tab={tab ?? "Params"} className={className} />;
  }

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
    case "text-input":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4"
            y="5.5"
            width="16"
            height="13"
            rx="3.5"
            fill="#059669"
            fillOpacity="0.08"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <path
            d="M8.5 9.5H15.5M12 9.5V15.2"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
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
    case "math-expression":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4"
            y="4.5"
            width="16"
            height="15"
            rx="3.5"
            fill="#059669"
            fillOpacity="0.08"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <text
            x="12"
            y="15"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill="#059669"
          >
            fx
          </text>
        </svg>
      );
    case "construct-series":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="5.5" cy="15.5" r="2" fill="#2C3038" />
          <circle cx="10" cy="13" r="2" fill="#059669" />
          <circle cx="14.5" cy="10.5" r="2" fill="#059669" />
          <circle cx="19" cy="8" r="2" fill="#10B981" />
        </svg>
      );
    case "construct-vector":
      return <GH2TabCategoryIcon tab="Vector" className={className} />;
    case "base-profile":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="5"
            y="7"
            width="14"
            height="10"
            rx="2.5"
            fill="#059669"
            fillOpacity="0.1"
            stroke="#141517"
            strokeWidth="1.45"
          />
          <circle cx="5" cy="7" r="1.8" fill="#059669" />
          <circle cx="19" cy="17" r="1.8" fill="#059669" />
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
    case "louver-mesh":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 5V19M9.6 5V19M14.4 5V19M19 5V19"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path
            d="M4 9H20M4 15H20"
            stroke="#2C3038"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      );
    case "rotate-twist":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M17.5 8.5A6.5 6.5 0 1 0 18.2 14.5"
            stroke="#059669"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path
            d="M15 6L18.2 8.7L15 11.2"
            stroke="#141517"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2" fill="#141517" />
        </svg>
      );
    case "scale-taper":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4.5"
            y="12.5"
            width="7"
            height="7"
            rx="1.2"
            stroke="#8A8D96"
            strokeDasharray="2 2"
            strokeWidth="1.35"
          />
          <rect
            x="8"
            y="4.5"
            width="11.5"
            height="11.5"
            rx="2"
            fill="#059669"
            fillOpacity="0.14"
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
    case "looping-cluster":
      return <GH2TabCategoryIcon tab="Flow" className={className} />;
  }
}
