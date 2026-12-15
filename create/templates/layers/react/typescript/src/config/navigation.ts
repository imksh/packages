import type { ComponentType } from "react";
import { FaHome, FaUser, FaCog, FaSlidersH } from "react-icons/fa";

export interface NavIconProps {
  size?: number;
  className?: string;
}

export interface NavChildItem {
  title: string;
  path: string;
  icon?: ComponentType<NavIconProps>;
  allowedRoles?: string[];
  hiddenForRoles?: string[];
}

export interface NavItem {
  title: string;
  path?: string;
  icon: ComponentType<NavIconProps>;
  children?: NavChildItem[];
  allowedRoles?: string[];
  hiddenForRoles?: string[];
}

export const navigation: NavItem[] = [
  {
    title: "Home",
    path: "/",
    icon: FaHome,
  },
  {
    title: "Account",
    icon: FaCog,
    children: [
      {
        title: "Profile",
        path: "/profile",
        icon: FaUser,
      },
      {
        title: "Settings",
        path: "/settings",
        icon: FaSlidersH,
      },
    ],
  },
];
