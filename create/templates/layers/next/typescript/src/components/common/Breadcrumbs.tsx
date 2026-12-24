"use client";
import React from "react";
import Link from "next/link";
import { useProgressRouter } from "../../hooks/useProgressRouter";
import { ArrowLeft, ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: React.ReactNode;
  path?: string;
  subtitle?: string;
  onClick?: () => void;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  maxLabelChars?: number;
  maxSubtitleChars?: number;
}

const DEFAULT_MAX_LABEL_CHARS = 50;
const DEFAULT_MAX_SUBTITLE_CHARS = 32;

function truncateWithEllipsis(
  value: string,
  maxChars: number,
): {
  text: string;
  wasTruncated: boolean;
} {
  if (value.length <= maxChars) {
    return { text: value, wasTruncated: false };
  }
  return {
    text: `${value.slice(0, maxChars).trimEnd()}...`,
    wasTruncated: true,
  };
}

function formatLabel(
  label: React.ReactNode,
  maxChars: number,
  isLast: boolean = false,
): { node: React.ReactNode; fullText?: string } {
  if (typeof label !== "string") {
    return { node: label };
  }
  const { text, wasTruncated } = truncateWithEllipsis(label, maxChars);
  return {
    node: text,
    fullText: wasTruncated ? label : isLast ? label : undefined,
  };
}

type DisplayCrumb =
  | {
      kind: "item";
      item: BreadcrumbItem;
      isLast: boolean;
      key: string;
    }
  | {
      kind: "ellipsis";
      tooltip?: string;
      key: string;
    };

export const Breadcrumbs = ({
  items,
  maxLabelChars = DEFAULT_MAX_LABEL_CHARS,
  maxSubtitleChars = DEFAULT_MAX_SUBTITLE_CHARS,
}: BreadcrumbsProps) => {
  const router = useProgressRouter();

  const displayEntries: DisplayCrumb[] =
    items.length > 4
      ? [
          { kind: "item", item: items[0], isLast: false, key: "crumb-0" },
          {
            kind: "ellipsis",
            tooltip: items
              .slice(1, items.length - 3)
              .map((hidden) =>
                typeof hidden.label === "string" ? hidden.label : "",
              )
              .filter(Boolean)
              .join(" / "),
            key: "crumb-ellipsis",
          },
          ...items.slice(-3).map((item, idx) => ({
            kind: "item" as const,
            item,
            isLast: idx === 2,
            key: `crumb-tail-${idx}`,
          })),
        ]
      : items.map((item, idx) => ({
          kind: "item" as const,
          item,
          isLast: idx === items.length - 1,
          key: `crumb-${idx}`,
        }));

  return (
    <div className="flex items-center gap-1.5 text-sm font-bold text-base-content/55 min-w-0 flex-1 overflow-hidden">
      <button
        type="button"
        onClick={() => router.back()}
        aria-label="Go back"
        className="btn btn-primary btn-soft btn-square btn-sm mr-1 hidden md:flex shrink-0"
      >
        <ArrowLeft size={16} />
      </button>
      {displayEntries.map((entry) => {
        if (entry.kind === "ellipsis") {
          return (
            <React.Fragment key={entry.key}>
              <span
                title={entry.tooltip || undefined}
                aria-label={entry.tooltip || "More breadcrumbs"}
                className="hidden md:inline-flex items-center px-1 text-base-content/45 select-none"
              >
                ...
              </span>
              <ChevronRight
                size={14}
                className="text-base-content/30 shrink-0 hidden md:block"
              />
            </React.Fragment>
          );
        }

        const { item, isLast } = entry;
        const formattedLabel = formatLabel(item.label, maxLabelChars, isLast);
        const formattedSubtitle = item.subtitle
          ? truncateWithEllipsis(item.subtitle, maxSubtitleChars)
          : null;

        return (
          <React.Fragment key={entry.key}>
            {item.path && !isLast ? (
              <Link
                href={item.path}
                onClick={item.onClick}
                title={formattedLabel.fullText}
                className="hover:text-primary transition-colors hidden md:flex items-center gap-1 whitespace-nowrap"
              >
                {formattedLabel.node}
              </Link>
            ) : item.onClick && !isLast ? (
              <button
                type="button"
                onClick={item.onClick}
                title={formattedLabel.fullText}
                className="hover:text-primary transition-colors hidden md:flex items-center gap-1 whitespace-nowrap"
              >
                {formattedLabel.node}
              </button>
            ) : (
              <div
                className={`flex flex-col min-w-0 ${isLast ? "flex-1" : ""}`}
              >
                <span
                  title={formattedLabel.fullText}
                  className={
                    isLast
                      ? "text-base font-bold leading-tight text-base-content tracking-tight truncate block"
                      : "whitespace-nowrap"
                  }
                >
                  {formattedLabel.node}
                </span>
                {formattedSubtitle && (
                  <span
                    title={
                      formattedSubtitle.wasTruncated ? item.subtitle : undefined
                    }
                    className="text-xs text-base-content/60 font-normal truncate"
                  >
                    {formattedSubtitle.text}
                  </span>
                )}
              </div>
            )}
            {!isLast && (
              <ChevronRight
                size={14}
                className="text-base-content/30 shrink-0 hidden md:block"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
