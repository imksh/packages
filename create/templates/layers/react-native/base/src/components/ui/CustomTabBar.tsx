import React, { useRef } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { LinearGradient } from "expo-linear-gradient";
import type {
  BottomTabBarProps,
  BottomTabNavigationOptions,
} from "expo-router/tabs";
import { Colors } from "../../constants/Colors";
import { getTabConfig } from "../../config/tabNavigation";
import Image from "./data-display/Image";
import { Txt } from "../common/Typography";

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export type CustomTabBarProps = BottomTabBarProps & {
  navigation?: {
    emit?: (event: Parameters<BottomTabBarProps["emitter"]["emit"]>[0]) => {
      defaultPrevented?: boolean;
    };
    navigate?: (name: string, params?: unknown) => void;
  };
  getTabIcon?: (
    routeName: string,
    isFocused: boolean,
  ) => keyof typeof Ionicons.glyphMap;
  badges?: Record<string, number>;
  showCenterButton?: boolean;
  centerButtonIcon?: keyof typeof Ionicons.glyphMap;
  onCenterButtonPress?: () => void;
  profileUrl?: string | null;
};

type TabOptionWithHref = BottomTabNavigationOptions & {
  href?: string | null;
};

interface TabItemProps {
  isFocused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  iconName: keyof typeof Ionicons.glyphMap;
  badgeCount?: number;
  colors: (typeof Colors)[keyof typeof Colors];
  isDark: boolean;
  profileUrl?: string | null;
}

const TabItem = React.memo(
  ({
    isFocused,
    onPress,
    onLongPress,
    iconName,
    badgeCount = 0,
    colors,
    isDark,
    profileUrl,
  }: TabItemProps) => {
    const hasAvatar = Boolean(profileUrl && profileUrl.trim());
    const activePillBg = hexWithAlpha(
      colors.baseContent,
      isDark ? 0.12 : 0.06,
    );
    const iconColor = isFocused ? colors.baseContent : colors.secondary;

    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.tabButton}
        activeOpacity={0.8}
      >
        <View style={styles.tabItem}>
          <View
            style={[
              styles.iconWrapper,
              isFocused && [styles.activePill, { backgroundColor: activePillBg }],
            ]}
          >
            {hasAvatar ? (
              <View
                style={[
                  styles.avatarWrapper,
                  {
                    borderColor: isFocused
                      ? colors.baseContent
                      : colors.secondary,
                    borderWidth: isFocused ? 2 : 1.5,
                  },
                ]}
              >
                <Image
                  src={profileUrl ?? undefined}
                  style={styles.avatarImage}
                  contentFit="cover"
                  fallbackIcon={
                    <Ionicons name={iconName} size={21} color={iconColor} />
                  }
                />
              </View>
            ) : (
              <Ionicons name={iconName} size={22} color={iconColor} />
            )}

            {badgeCount > 0 && (
              <View
                style={[
                  styles.badge,
                  {
                    top: isFocused ? 6 : -4,
                    right: isFocused ? 12 : -7,
                    backgroundColor: colors.error,
                    borderColor: colors.base100,
                  },
                ]}
              >
                <Txt
                  variant="xs"
                  weight="bold"
                  style={{
                    fontSize: 9,
                    lineHeight: 12,
                    color: "#FFFFFF",
                  }}
                >
                  {badgeCount > 99 ? "99+" : badgeCount}
                </Txt>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  },
);
TabItem.displayName = "TabItem";

export default function CustomTabBar({
  state,
  descriptors,
  navigation,
  emitter,
  navigateToTab,
  getTabIcon,
  badges,
  showCenterButton = false,
  centerButtonIcon = "add",
  onCenterButtonPress,
  profileUrl,
}: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const isDark = (colorScheme ?? "light") === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const lastCenterPressTime = useRef(0);

  const handleCenterButtonPress = () => {
    const now = Date.now();
    if (now - lastCenterPressTime.current < 750) {
      return;
    }
    lastCenterPressTime.current = now;
    onCenterButtonPress?.();
  };

  const currentRoute = state.routes[state.index];
  const currentOptions = descriptors[currentRoute.key]?.options as
    | TabOptionWithHref
    | undefined;
  const flatTabBarStyle = currentOptions?.tabBarStyle
    ? (StyleSheet.flatten(
        currentOptions.tabBarStyle as StyleProp<ViewStyle>,
      ) as ViewStyle | undefined)
    : undefined;
  if (flatTabBarStyle?.display === "none") {
    return null;
  }

  const bottomOffset = Math.max(insets.bottom, 10) + 4;
  const fadeHeight = bottomOffset + 74;
  const fadeColors: [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ] = [
    hexWithAlpha(colors.base100, 0),
    hexWithAlpha(colors.base100, 0.03),
    hexWithAlpha(colors.base100, 0.1),
    hexWithAlpha(colors.base100, 0.24),
    hexWithAlpha(colors.base100, 0.48),
    hexWithAlpha(colors.base100, 0.76),
    hexWithAlpha(colors.base100, 0.94),
    colors.base100,
  ];

  const visibleRoutes = state.routes.filter((r) => {
    const opts = descriptors[r.key]?.options as TabOptionWithHref | undefined;
    const flatItemStyle = opts?.tabBarItemStyle
      ? (StyleSheet.flatten(
          opts.tabBarItemStyle as StyleProp<ViewStyle>,
        ) as ViewStyle | undefined)
      : undefined;
    return opts?.href !== null && flatItemStyle?.display !== "none";
  });

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={fadeColors}
        locations={[0, 0.16, 0.34, 0.52, 0.68, 0.82, 0.92, 1]}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: fadeHeight,
        }}
        pointerEvents="none"
      />

      <View
        style={[
          styles.container,
          {
            bottom: bottomOffset,
            backgroundColor: colors.base100,
            borderColor: isDark
              ? "rgba(255, 255, 255, 0.12)"
              : "rgba(15, 23, 42, 0.07)",
          },
        ]}
      >
        {(() => {
          const children: React.ReactNode[] = [];

          visibleRoutes.forEach((route, visibleIndex: number) => {
            const routeIndex = state.routes.findIndex(
              (r) => r.key === route.key,
            );
            const isFocused = state.index === routeIndex;

            const onPress = () => {
              const emitFn = navigation?.emit || emitter?.emit;
              const event = emitFn
                ? emitFn({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  })
                : { defaultPrevented: false };

              if (!isFocused && !event?.defaultPrevented) {
                if (navigateToTab) {
                  navigateToTab(route.key);
                } else if (navigation?.navigate) {
                  navigation.navigate(route.name, route.params);
                }
              }
            };

            const onLongPress = () => {
              const emitFn = navigation?.emit || emitter?.emit;
              if (emitFn) {
                emitFn({
                  type: "tabLongPress",
                  target: route.key,
                });
              }
            };

            const tabConfig = getTabConfig(route.name);
            const fallbackBase = tabConfig?.baseIcon || "home";
            const iconName: keyof typeof Ionicons.glyphMap = getTabIcon
              ? getTabIcon(route.name, isFocused)
              : ((isFocused
                  ? fallbackBase
                  : `${fallbackBase}-outline`) as keyof typeof Ionicons.glyphMap);

            if (
              showCenterButton &&
              visibleIndex === Math.floor(visibleRoutes.length / 2)
            ) {
              children.push(
                <TabItem
                  key="center-btn"
                  isFocused={false}
                  onPress={handleCenterButtonPress}
                  iconName={centerButtonIcon}
                  colors={colors}
                  isDark={isDark}
                />,
              );
            }

            const isProfileTab =
              route.name.toLowerCase() === "profile" ||
              route.name.toLowerCase().includes("profile");

            children.push(
              <TabItem
                key={route.key}
                isFocused={isFocused}
                onPress={onPress}
                onLongPress={onLongPress}
                iconName={iconName}
                badgeCount={badges?.[route.name] ?? 0}
                colors={colors}
                isDark={isDark}
                profileUrl={isProfileTab ? profileUrl : undefined}
              />,
            );
          });

          return children;
        })()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 18,
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderRadius: 28,
    borderWidth: 1,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 1,
    left: 0,
    right: 0,
    height: 54,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  tabItem: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    height: 44,
  },
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  activePill: {
    width: "92%",
    maxWidth: 66,
    height: 44,
    borderRadius: 22,
  },
  avatarWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
  },
});
