"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import Cookies from "js-cookie";
import { apiFetch } from "./api";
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
  login: (token: string, refreshToken: string, user: User, redirectUrl?: string) => void;
  logout: () => void;
  setActiveChurch: (church: ActiveChurch | null) => void;
  exitChurchMode: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  activeChurch: null,
  loading: true,
  login: () => {},
  logout: () => {},
  setActiveChurch: () => {},
  exitChurchMode: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [activeChurch, setActiveChurchState] = useState<ActiveChurch | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const initAuth = async () => {
      const token = Cookies.get("token");
      const isPublicRoute =
        pathname === "/" ||
        pathname?.startsWith("/register-church") ||
        pathname?.startsWith("/login") ||
        pathname?.startsWith("/admin/login") ||
        pathname?.startsWith("/forgot-password") ||
        pathname?.startsWith("/reset-password") ||
        pathname?.startsWith("/share") ||
        pathname?.startsWith("/delete-account");

      if (token) {
        try {
          const res = await apiFetch("/user/profile");
          if (res?.data) {
            const userData = res.data.user || res.data;
            setUser({
              ...userData,
              avatar: userData.image || userData.avatar || "https://i.ibb.co/z5YHLV9/profile.png",
            });

            // Set active church depending on role
            if (userData.role !== "SUPER_ADMIN" && userData.church) {
              const churchObj = typeof userData.church === "object" ? userData.church : { _id: userData.church, name: "Church" };
              setActiveChurchState(churchObj);
              Cookies.set("active_church_id", churchObj._id, { expires: 7 });
            } else if (userData.role === "SUPER_ADMIN") {
              const savedChurch = typeof window !== "undefined" ? localStorage.getItem("active_church_data") : null;
              const savedChurchId = Cookies.get("active_church_id");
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
            }
          }
        } catch (error) {
          if (!Cookies.get("token")) {
            if (!isPublicRoute) {
              if (pathname?.startsWith("/admin")) {
                router.push("/admin/login");
              } else {
                router.push("/login");
              }
            }
          }
        }
      } else {
        if (!isPublicRoute) {
          if (pathname?.startsWith("/admin")) {
            router.push("/admin/login");
          } else {
            router.push("/login");
          }
        }
      }
      setLoading(false);
    };
    initAuth();
  }, [pathname, router]);

  const setActiveChurch = (church: ActiveChurch | null) => {
    if (church) {
      Cookies.set("active_church_id", church._id, { expires: 7 });
      if (typeof window !== "undefined") {
        localStorage.setItem("active_church_data", JSON.stringify(church));
      }
      setActiveChurchState(church);
    } else {
      Cookies.remove("active_church_id");
      if (typeof window !== "undefined") {
        localStorage.removeItem("active_church_data");
      }
      setActiveChurchState(null);
    }
  };

  const exitChurchMode = () => {
    setActiveChurch(null);
    router.push("/churches");
  };

  const login = (token: string, refreshToken: string, userData: any, redirectUrl?: string) => {
    Cookies.set("token", token, { expires: 7 });
    Cookies.set("refreshToken", refreshToken, { expires: 7 });

    const churchId = userData?.church?._id || userData?.church;
    if (churchId && typeof churchId === "string") {
      Cookies.set("active_church_id", churchId, { expires: 7 });
      if (typeof userData.church === "object") {
        setActiveChurchState(userData.church);
        if (typeof window !== "undefined") {
          localStorage.setItem("active_church_data", JSON.stringify(userData.church));
        }
      }
    }

    setUser({
      ...userData,
      avatar: userData.image || userData.avatar || "https://i.ibb.co/z5YHLV9/profile.png",
    });

    if (redirectUrl) {
      router.push(redirectUrl);
    } else if (userData?.role === "SUPER_ADMIN") {
      router.push("/admin");
    } else {
      router.push("/dashboard");
    }
  };

  const logout = () => {
    Cookies.remove("token");
    Cookies.remove("refreshToken");
    Cookies.remove("active_church_id");
    if (typeof window !== "undefined") {
      localStorage.removeItem("active_church_data");
    }
    setUser(null);
    setActiveChurchState(null);
    if (pathname?.startsWith("/admin")) {
      router.push("/admin/login");
    } else {
      router.push("/login");
    }
  };

  return (
    <AuthContext.Provider value={{ user, activeChurch, loading, login, logout, setActiveChurch, exitChurchMode }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
