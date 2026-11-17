"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import Cookies from "js-cookie";
import { apiFetch, isSuperPortalPath } from "./api";
import { useRouter, usePathname } from "next/navigation";

export interface ActiveChurch {
  _id: string;
  name: string;
  slug?: string;
  logo_url?: string;
  city?: string;
  country?: string;
  isDefault?: boolean;
  contact_email?: string;
}

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  church?: any;
}

interface AuthContextType {
  user: User | null;
  activeChurch: ActiveChurch | null;
  loading: boolean;
  portal: "super" | "church";
  login: (token: string, refreshToken: string, user: User, redirectUrl?: string, portalType?: "super" | "church") => void;
  logout: () => void;
  setActiveChurch: (church: ActiveChurch | null) => void;
  exitChurchMode: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  activeChurch: null,
  loading: true,
  portal: "church",
  login: () => {},
  logout: () => {},
  setActiveChurch: () => {},
  exitChurchMode: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [activeChurch, setActiveChurchState] = useState<ActiveChurch | null>(null);
  const [loading, setLoading] = useState(true);
  const [portal, setPortal] = useState<"super" | "church">("church");
  const router = useRouter();
  const pathname = usePathname();

  const resolvePortal = (): "super" | "church" => {
    if (typeof window !== "undefined") {
      if (isSuperPortalPath(pathname)) {
        sessionStorage.setItem("portal_mode", "super");
        return "super";
      }
      if (pathname?.startsWith("/church") || pathname?.startsWith("/charch")) {
        sessionStorage.setItem("portal_mode", "church");
        return "church";
      }
      const savedPortal = sessionStorage.getItem("portal_mode");
      if (savedPortal === "super" || savedPortal === "church") {
        return savedPortal;
      }
    }

    if (isSuperPortalPath(pathname)) return "super";

    const hasSuper = !!Cookies.get("super_token");
    const hasChurch = !!Cookies.get("church_token") || !!Cookies.get("token");

    if (hasSuper && !hasChurch) return "super";
    return "church";
  };

  useEffect(() => {
    const initAuth = async () => {
      const currentPortal = resolvePortal();
      setPortal(currentPortal);

      const isPublicRoute =
        pathname === "/" ||
        pathname?.startsWith("/register-church") ||
        pathname?.startsWith("/login") ||
        pathname?.startsWith("/church/login") ||
        pathname?.startsWith("/charch/login") ||
        pathname?.startsWith("/admin/login") ||
        pathname?.startsWith("/forgot-password") ||
        pathname?.startsWith("/reset-password") ||
        pathname?.startsWith("/share") ||
        pathname?.startsWith("/delete-account");

      const isSuper = currentPortal === "super";
      const token = isSuper
        ? (Cookies.get("super_token") || Cookies.get("token"))
        : (Cookies.get("church_token") || Cookies.get("token"));

      if (token) {
        try {
          const res = await apiFetch("/user/profile");
          if (res?.data) {
            const userData = res.data.user || res.data;
            const fullUser = {
              ...userData,
              avatar: userData.image || userData.avatar || "https://i.ibb.co/z5YHLV9/profile.png",
            };
            setUser(fullUser);

            if (isSuper) {
              if (typeof window !== "undefined") {
                sessionStorage.setItem("super_user", JSON.stringify(fullUser));
              }
              // Super admin active church impersonation
              const savedChurchId = Cookies.get("super_active_church_id");
              const savedChurch = typeof window !== "undefined" ? localStorage.getItem("super_active_church_data") : null;
              if (savedChurch && savedChurchId) {
                try {
                  const parsed = JSON.parse(savedChurch);
                  if (parsed?._id === savedChurchId) {
                    setActiveChurchState(parsed);
                  }
                } catch (e) {
                  // ignore
                }
              }
            } else {
              if (typeof window !== "undefined") {
                sessionStorage.setItem("church_user", JSON.stringify(fullUser));
              }
              if (userData.church) {
                const churchObj = typeof userData.church === "object" ? userData.church : { _id: userData.church, name: "Church" };
                setActiveChurchState(churchObj);
                Cookies.set("church_active_church_id", churchObj._id, { expires: 7 });
                Cookies.set("active_church_id", churchObj._id, { expires: 7 });
              }
            }
          }
        } catch (error) {
          const checkToken = isSuper ? Cookies.get("super_token") : (Cookies.get("church_token") || Cookies.get("token"));
          if (!checkToken && !isPublicRoute) {
            if (isSuper) {
              router.push("/admin/login");
            } else {
              router.push("/church/login");
            }
          }
        }
      } else {
        setUser(null);
        setActiveChurchState(null);
        if (!isPublicRoute) {
          if (isSuper) {
            router.push("/admin/login");
          } else {
            router.push("/church/login");
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [pathname, router]);

  const setActiveChurch = (church: ActiveChurch | null) => {
    const isSuper = portal === "super" || isSuperPortalPath(pathname);
    if (church) {
      if (isSuper) {
        Cookies.set("super_active_church_id", church._id, { expires: 7 });
        if (typeof window !== "undefined") {
          localStorage.setItem("super_active_church_data", JSON.stringify(church));
        }
      } else {
        Cookies.set("church_active_church_id", church._id, { expires: 7 });
        Cookies.set("active_church_id", church._id, { expires: 7 });
        if (typeof window !== "undefined") {
          localStorage.setItem("church_active_church_data", JSON.stringify(church));
        }
      }
      setActiveChurchState(church);
    } else {
      if (isSuper) {
        Cookies.remove("super_active_church_id");
        if (typeof window !== "undefined") {
          localStorage.removeItem("super_active_church_data");
        }
      } else {
        Cookies.remove("church_active_church_id");
        Cookies.remove("active_church_id");
        if (typeof window !== "undefined") {
          localStorage.removeItem("church_active_church_data");
        }
      }
      setActiveChurchState(null);
    }
  };

  const exitChurchMode = () => {
    setActiveChurch(null);
    router.push("/admin/churches");
  };

  const login = (
    token: string,
    refreshToken: string,
    userData: any,
    redirectUrl?: string,
    portalType?: "super" | "church"
  ) => {
    const isSuper = portalType === "super" || userData?.role === "SUPER_ADMIN";

    if (isSuper) {
      setPortal("super");
      Cookies.set("super_token", token, { expires: 7 });
      Cookies.set("super_refreshToken", refreshToken, { expires: 7 });
      if (typeof window !== "undefined") {
        sessionStorage.setItem("portal_mode", "super");
        sessionStorage.setItem("super_user", JSON.stringify(userData));
      }
    } else {
      setPortal("church");
      Cookies.set("church_token", token, { expires: 7 });
      Cookies.set("church_refreshToken", refreshToken, { expires: 7 });
      // Legacy mirror
      Cookies.set("token", token, { expires: 7 });
      Cookies.set("refreshToken", refreshToken, { expires: 7 });

      const churchId = userData?.church?._id || userData?.church;
      if (churchId && typeof churchId === "string") {
        Cookies.set("church_active_church_id", churchId, { expires: 7 });
        Cookies.set("active_church_id", churchId, { expires: 7 });
        if (typeof userData.church === "object") {
          setActiveChurchState(userData.church);
          if (typeof window !== "undefined") {
            localStorage.setItem("active_church_data", JSON.stringify(userData.church));
          }
        }
      }
      if (typeof window !== "undefined") {
        sessionStorage.setItem("portal_mode", "church");
        sessionStorage.setItem("church_user", JSON.stringify(userData));
      }
    }

    const fullUser = {
      ...userData,
      avatar: userData.image || userData.avatar || "https://i.ibb.co/z5YHLV9/profile.png",
    };
    setUser(fullUser);

    if (redirectUrl) {
      router.push(redirectUrl);
    } else if (isSuper) {
      router.push("/admin");
    } else {
      router.push("/church/dashboard");
    }
  };

  const logout = () => {
    const isSuper = portal === "super" || isSuperPortalPath(pathname);

    if (isSuper) {
      Cookies.remove("super_token");
      Cookies.remove("super_refreshToken");
      Cookies.remove("super_active_church_id");
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("portal_mode");
        sessionStorage.removeItem("super_user");
        localStorage.removeItem("super_active_church_data");
      }
      setUser(null);
      setActiveChurchState(null);
      router.push("/admin/login");
    } else {
      Cookies.remove("church_token");
      Cookies.remove("church_refreshToken");
      Cookies.remove("church_active_church_id");
      Cookies.remove("token");
      Cookies.remove("refreshToken");
      Cookies.remove("active_church_id");
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("portal_mode");
        sessionStorage.removeItem("church_user");
        localStorage.removeItem("active_church_data");
      }
      setUser(null);
      setActiveChurchState(null);
      router.push("/church/login");
    }
  };

  return (
    <AuthContext.Provider value={{ user, activeChurch, loading, portal, login, logout, setActiveChurch, exitChurchMode }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
