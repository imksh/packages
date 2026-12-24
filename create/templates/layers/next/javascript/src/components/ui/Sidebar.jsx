"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProgressRouter } from "../../hooks/useProgressRouter";
import { IoClose } from "react-icons/io5";
import { ChevronDown, ChevronUp, Moon, Sun } from "lucide-react";
import { GoSidebarCollapse, GoSidebarExpand } from "react-icons/go";
import { CiLogout } from "react-icons/ci";
import { motion, AnimatePresence } from "framer-motion";
import { useUiStore } from "../../store/useUiStore";
import { navigation } from "../../config/navigation";
import appConfig from "../../config/appConfig";
import useWindowSize from "../../hooks/useWindowSize";
import { useAuthStore } from "../../store/useAuthStore";
import { GestureWrapper } from "../common/GestureWrapper";
const isRouteActive = (pathname, path) => {
  if (!path) return false;
  return path === "/" ? pathname === "/" : pathname.startsWith(path);
};
const Sidebar = () => {
  const {
    open,
    close,
    collapsed,
    toggleCollapsed,
    theme,
    toggleTheme,
    isNavigating,
    pendingPath,
  } = useUiStore();
  const { logout, user } = useAuthStore();
  const { width } = useWindowSize();
  const pathname = usePathname();
  const activePathname = isNavigating && pendingPath ? pendingPath : pathname;
  const router = useProgressRouter();
  const isMobile = width < 1024; // lg breakpoint

  const [openMenus, setOpenMenus] = useState({});
  const showSidebar = !isMobile || open;

  // Auto-expand parent group when a nested route is active
  useEffect(() => {
    navigation.forEach((item) => {
      if (
        item.children?.some((child) =>
          isRouteActive(activePathname, child.path),
        )
      ) {
        setOpenMenus((prev) =>
          prev[item.title]
            ? prev
            : {
                ...prev,
                [item.title]: true,
              },
        );
      }
    });
  }, [activePathname]);
  const toggleMenu = (title) => {
    setOpenMenus((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };
  const canViewItem = (item) => {
    const orgRole = user?.orgRole;
    const isUserAdmin =
      user?.role === "ADMIN" ||
      user?.role === "APP_ADMIN" ||
      orgRole === "OWNER" ||
      orgRole === "ADMIN";
    if (item.hiddenForRoles) {
      if (
        isUserAdmin &&
        (item.hiddenForRoles.includes("OWNER") ||
          item.hiddenForRoles.includes("ADMIN"))
      ) {
        return false;
      }
      if (orgRole && item.hiddenForRoles.includes(orgRole)) {
        return false;
      }
    }
    if (!item.allowedRoles) return true;
    if (user?.role === "ADMIN" || user?.role === "APP_ADMIN") return true;
    if (!orgRole) return true;
    return item.allowedRoles.includes(orgRole);
  };
  const handleLogout = async () => {
    await logout();
    close();
    router.replace("/login");
  };
  const visibleNavigation = navigation.filter((item) => canViewItem(item));
  return (
    <>
      {/* Overlay with AnimatePresence */}
      <AnimatePresence>
        {isMobile && open && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: 0.2,
            }}
            className="fixed inset-0 bg-base-100/40 z-40 lg:hidden"
            onClick={close}
          />
        )}
      </AnimatePresence>

      {/* Sidebar with AnimatePresence */}
      <AnimatePresence>
        {showSidebar && (
          <motion.aside
            initial={
              isMobile
                ? {
                    x: "-100%",
                  }
                : false
            }
            animate={{
              x: 0,
            }}
            exit={
              isMobile
                ? {
                    x: "-100%",
                  }
                : undefined
            }
            transition={{
              type: "tween",
              duration: 0.25,
              ease: "easeInOut",
            }}
            className={`
              fixed lg:static top-0 left-0 z-50
              h-screen bg-base-200 border-r border-base-300
              flex flex-col overflow-hidden
              transition-[width] duration-300
              ${collapsed ? "w-18" : "w-[75%] md:w-[16%] md:max-w-60"}
            `}
          >
            <GestureWrapper
              onSwipeLeft={() => {
                if (isMobile) close();
              }}
              className="flex flex-col flex-1 min-h-0"
            >
              {/* Header */}
              <div
                className={`h-16 border-b border-base-300 flex items-center justify-between ${collapsed ? "px-3 justify-center" : "px-5"}`}
              >
                <div className="flex items-center gap-3">
                  {appConfig.app.logo ? (
                    <img
                      src={appConfig.app.logo}
                      alt=""
                      className="w-8 h-8 rounded-lg shrink-0"
                    />
                  ) : (
                    <div className="flex items-center">
                      <div className="bg-primary w-8 h-8 rounded-lg flex items-center justify-center text-primary-content font-bold shrink-0">
                        {appConfig.app.name.charAt(0)}
                      </div>
                    </div>
                  )}
                  <h1
                    className={`text-xl font-black text-primary whitespace-nowrap overflow-hidden ${collapsed ? "hidden" : ""}`}
                  >
                    {appConfig.app.name}
                  </h1>
                </div>

                <button
                  className={`btn btn-sm btn-circle btn-ghost lg:hidden ${collapsed ? "hidden" : ""}`}
                  onClick={close}
                >
                  <IoClose size={20} />
                </button>
              </div>

              {/* Navigation */}
              <nav
                className="flex-1 overflow-y-auto p-2.5 space-y-1"
                data-lenis-prevent
              >
                {visibleNavigation.map((item) => {
                  const Icon = item.icon;
                  const visibleChildren = (item.children || []).filter((c) =>
                    canViewItem(c),
                  );
                  const hasChildren = visibleChildren.length > 0;
                  if (hasChildren) {
                    const isMenuOpen = Boolean(openMenus[item.title]);
                    const hasActiveChild = visibleChildren.some((child) =>
                      isRouteActive(activePathname, child.path),
                    );
                    return (
                      <div key={item.title} className="space-y-1">
                        <button
                          type="button"
                          onClick={() => toggleMenu(item.title)}
                          title={collapsed ? item.title : ""}
                          aria-expanded={isMenuOpen}
                          className={`w-full flex items-center rounded-box h-12 transition-colors ${hasActiveChild ? "bg-primary/15 text-primary font-semibold" : "hover:bg-base-300 text-base-content"} ${collapsed ? "justify-center gap-1 px-1.5" : "gap-3 px-4"}`}
                        >
                          <Icon size={18} className="shrink-0" />
                          {!collapsed && (
                            <span className="font-medium whitespace-nowrap flex-1 text-left truncate">
                              {item.title}
                            </span>
                          )}
                          {isMenuOpen ? (
                            <ChevronUp
                              size={collapsed ? 13 : 16}
                              className="shrink-0 opacity-75"
                            />
                          ) : (
                            <ChevronDown
                              size={collapsed ? 13 : 16}
                              className="shrink-0 opacity-75"
                            />
                          )}
                        </button>

                        <AnimatePresence initial={false}>
                          {isMenuOpen && (
                            <motion.div
                              initial={{
                                opacity: 0,
                                height: 0,
                              }}
                              animate={{
                                opacity: 1,
                                height: "auto",
                              }}
                              exit={{
                                opacity: 0,
                                height: 0,
                              }}
                              transition={{
                                duration: 0.2,
                                ease: "easeInOut",
                              }}
                              className="overflow-hidden"
                            >
                              <div
                                className={
                                  collapsed
                                    ? "flex flex-col items-center gap-1 py-1 bg-base-300/40 rounded-box"
                                    : "pl-3 ml-4 border-l border-base-300 space-y-1 py-0.5"
                                }
                              >
                                {visibleChildren.map((child) => {
                                  const ChildIcon = child.icon;
                                  const isChildActive = isRouteActive(
                                    activePathname,
                                    child.path,
                                  );
                                  return (
                                    <Link
                                      key={child.path}
                                      href={child.path}
                                      onClick={isMobile ? close : undefined}
                                      title={collapsed ? child.title : ""}
                                      className={`flex items-center rounded-box transition-colors ${isChildActive ? "bg-primary text-primary-content" : "hover:bg-base-300 text-base-content/85"} ${collapsed ? "w-10 h-9 justify-center px-0" : "gap-2.5 px-3 py-2.5 text-sm"}`}
                                    >
                                      {ChildIcon ? (
                                        <ChildIcon
                                          size={15}
                                          className="shrink-0"
                                        />
                                      ) : (
                                        <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                                      )}
                                      {!collapsed && (
                                        <span className="font-medium whitespace-nowrap truncate">
                                          {child.title}
                                        </span>
                                      )}
                                    </Link>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  }
                  const targetPath = item.path || "/";
                  const isActive = isRouteActive(activePathname, targetPath);
                  return (
                    <Link
                      key={targetPath}
                      href={targetPath}
                      onClick={isMobile ? close : undefined}
                      title={collapsed ? item.title : ""}
                      className={`flex items-center gap-3 rounded-box px-4 py-3 h-12 transition-colors ${isActive ? "bg-primary text-primary-content" : "hover:bg-base-300"} ${collapsed ? "justify-center px-0" : ""}`}
                    >
                      <Icon size={18} className="shrink-0" />
                      {!collapsed && (
                        <span className="font-medium whitespace-nowrap truncate">
                          {item.title}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              {/* Footer with Actions */}
              <div
                className={`p-3 border-t border-base-300/50 shrink-0 flex gap-2 ${collapsed ? "flex-col items-center justify-center" : "flex-row items-center justify-between"}`}
              >
                <button
                  onClick={handleLogout}
                  className={`btn btn-sm btn-circle btn-soft btn-error ${collapsed ? "hidden" : "flex"}`}
                  title="Logout"
                >
                  <CiLogout size={18} />
                </button>

                <div
                  className={`flex items-center gap-2 ${collapsed ? "flex-col" : ""}`}
                >
                  <button
                    onClick={toggleTheme}
                    className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                    title="Toggle Theme"
                  >
                    <div
                      className={`btn btn-sm btn-circle btn-primary btn-soft pointer-events-none ${collapsed ? "hidden" : "flex"}`}
                    >
                      {theme === "dark" ? (
                        <Sun size={16} className="shrink-0" />
                      ) : (
                        <Moon size={16} className="shrink-0" />
                      )}
                    </div>
                    {!collapsed && (
                      <span className="md:hidden font-medium text-sm text-base-content/80">
                        {theme === "dark" ? "Dark Mode" : "Light Mode"}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={toggleCollapsed}
                    className="btn btn-sm btn-circle btn-outline border-none text-base-content/70 hover:text-base-content hover:bg-base-300/60 hidden md:flex"
                    title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                  >
                    {collapsed ? (
                      <GoSidebarExpand size={18} />
                    ) : (
                      <GoSidebarCollapse size={18} />
                    )}
                  </button>
                </div>
              </div>
            </GestureWrapper>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
export default Sidebar;
