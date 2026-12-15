import type { ReactNode } from "react";
import { Text, TextProps, TextStyle } from "react-native";
import i18n from "i18next";
import { useLanguageStore } from "../../store/useLanguageStore";
import type { TxKeyPath, TranslationParams } from "../../i18n/types";

export const FontFamily = {
  regular: "InterRegular",
  medium: "InterMedium",
  semibold: "InterSemiBold",
  bold: "InterBold",
  extrabold: "InterExtraBold",
} as const;

export type TxtVariant =
  | "caption"
  | "xxs"
  | "xs"
  | "sm"
  | "base"
  | "regular"
  | "md"
  | "lg"
  | "xl"
  | "2xl"
  | "3xl"
  | "4xl"
  | "5xl"
  | "6xl"
  | "7xl"
  | "h1"
  | "h2"
  | "h3"
  | "h4";

export interface TxtProps extends TextProps {
  /** Translation key path (e.g. 'common.save', 'auth.login') */
  t?: TxKeyPath;
  /** Parameters for dynamic interpolation and pluralization */
  params?: TranslationParams;
  /** Typography variant */
  variant?: TxtVariant;
  /** Ergonomic alias for variant (e.g. size="sm") */
  size?: TxtVariant;
  color?: string;
  align?: "auto" | "left" | "right" | "center" | "justify";
  weight?: "normal" | "medium" | "bold" | "semibold" | "black";
  children?: ReactNode;
  className?: string;
}

const warnedKeys = new Set<string>();

function reportMissingKey(key: string, fallback?: any) {
  if (!__DEV__ || warnedKeys.has(key)) return;
  warnedKeys.add(key);
  console.warn(
    `[i18n] Missing translation key: "${key}". Fallback used: "${typeof fallback === "string" ? fallback : "(none)"}"`
  );
}

/**
 * Base Typography component — handles styling, font family mapping, NativeWind classes.
 * Completely decoupled from i18n subscriptions for zero overhead on static text.
 */
const BaseTxt = ({
  variant = "base",
  color,
  align,
  weight,
  style,
  className = "",
  children,
  ...props
}: TxtProps) => {
  const getVariantStyles = () => {
    switch (variant) {
      case "caption":
        return { fontFamily: FontFamily.regular, fontSize: 10 };
      case "xxs":
        return { fontFamily: FontFamily.regular, fontSize: 8 };
      case "xs":
        return { fontFamily: FontFamily.regular, fontSize: 10 };
      case "sm":
        return { fontFamily: FontFamily.regular, fontSize: 12 };
      case "regular":
      case "base":
        return { fontFamily: FontFamily.regular, fontSize: 14 };
      case "md":
        return { fontFamily: FontFamily.medium, fontSize: 16 };
      case "lg":
      case "h4":
        return { fontFamily: FontFamily.semibold, fontSize: 18 };
      case "xl":
      case "h3":
        return { fontFamily: FontFamily.bold, fontSize: 20 };
      case "2xl":
      case "h2":
        return { fontFamily: FontFamily.bold, fontSize: 24 };
      case "3xl":
      case "h1":
        return { fontFamily: FontFamily.extrabold, fontSize: 30 };
      case "4xl":
        return { fontFamily: FontFamily.extrabold, fontSize: 36 };
      case "5xl":
        return { fontFamily: FontFamily.extrabold, fontSize: 48 };
      case "6xl":
        return { fontFamily: FontFamily.extrabold, fontSize: 60 };
      case "7xl":
        return { fontFamily: FontFamily.extrabold, fontSize: 72 };
      default:
        return { fontFamily: FontFamily.regular, fontSize: 14 };
    }
  };

  const baseStyle = getVariantStyles();
  const hasColorClass = className.split(" ").some((c) => {
    if (!c.startsWith("text-")) return false;
    const val = c.substring(5).split("/")[0]; // handle potential opacity suffix like text-white/80
    const nonColors = [
      "xxs",
      "xs",
      "sm",
      "base",
      "md",
      "lg",
      "xl",
      "2xl",
      "3xl",
      "4xl",
      "5xl",
      "6xl",
      "7xl",
      "caption",
      "center",
      "left",
      "right",
      "justify",
      "start",
      "end",
      "wrap",
      "nowrap",
      "balance",
      "pretty",
      "clip",
      "ellipsis",
      "truncate",
    ];
    return !nonColors.includes(val);
  });
  const defaultColorClass =
    hasColorClass || color
      ? ""
      : variant === "xs" || variant === "caption"
        ? "text-secondary"
        : "text-base-content";

  const customStyles: TextStyle = {};
  if (color) customStyles.color = color;
  if (align) customStyles.textAlign = align;

  // Intercept font weight classes from Nativewind or weight prop
  let finalClassName = className;

  const resolvedWeight =
    weight ||
    (finalClassName.includes("font-black") ||
    finalClassName.includes("font-extrabold")
      ? "black"
      : finalClassName.includes("font-bold")
        ? "bold"
        : finalClassName.includes("font-semibold")
          ? "semibold"
          : finalClassName.includes("font-medium")
            ? "medium"
            : null);

  if (resolvedWeight === "black") {
    customStyles.fontFamily = FontFamily.extrabold;
    customStyles.fontWeight = "normal"; // Prevent Android fallback
  } else if (resolvedWeight === "bold") {
    customStyles.fontFamily = FontFamily.bold;
    customStyles.fontWeight = "normal";
  } else if (resolvedWeight === "semibold") {
    customStyles.fontFamily = FontFamily.semibold;
    customStyles.fontWeight = "normal";
  } else if (resolvedWeight === "medium") {
    customStyles.fontFamily = FontFamily.medium;
    customStyles.fontWeight = "normal";
  } else if (resolvedWeight === "normal") {
    customStyles.fontFamily = FontFamily.regular;
    customStyles.fontWeight = "normal";
  }

  // Strip weight classes since we handle them manually
  finalClassName = finalClassName
    .replace(/font-black/g, "")
    .replace(/font-extrabold/g, "")
    .replace(/font-bold/g, "")
    .replace(/font-semibold/g, "")
    .replace(/font-medium/g, "");

  return (
    <Text
      className={`${defaultColorClass} ${finalClassName}`}
      style={[baseStyle, customStyles, style]}
      textBreakStrategy="simple"
      {...props}
    >
      {children}
    </Text>
  );
};

/**
 * Translated Typography wrapper — only mounted when `t` prop is provided.
 * Subscribes to centralized language state and resolves translation with fallback.
 */
const TranslatedTxt = ({
  t,
  params,
  children,
  ...props
}: TxtProps & { t: TxKeyPath }) => {
  // Subscribes only to language changes; zero re-renders during normal scrolling
  useLanguageStore((s) => s.language);

  const exists = i18n.exists(t);
  let content: ReactNode = children;

  if (exists) {
    content = i18n.t(t, {
      ...params,
      defaultValue: typeof children === "string" ? children : undefined,
    });
  } else {
    reportMissingKey(t, children);
    if (children !== undefined && children !== null) {
      content = children;
    } else {
      content = __DEV__ ? `[MISSING: ${t}]` : t;
    }
  }

  return <BaseTxt {...props}>{content}</BaseTxt>;
};

/**
 * Main Typography Component:
 * - If `t` is passed: renders reactive translation with fallback.
 * - If `t` is omitted: renders standard typography with zero i18n overhead.
 */
export const Txt = ({ t, size, variant, ...props }: TxtProps) => {
  const resolvedVariant = variant || size || "base";

  if (t) {
    return <TranslatedTxt t={t} variant={resolvedVariant} {...props} />;
  }

  return <BaseTxt variant={resolvedVariant} {...props} />;
};
