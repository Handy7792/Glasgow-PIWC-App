"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import Cookies from "js-cookie";
import { apiFetch } from "./api";
import { useRouter, usePathname } from "next/navigation";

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
  loading: boolean;
  login: (token: string, refreshToken: string, user: User, redirectUrl?: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  logout: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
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

  const login = (token: string, refreshToken: string, userData: any, redirectUrl?: string) => {
    Cookies.set("token", token, { expires: 7 });
    Cookies.set("refreshToken", refreshToken, { expires: 7 });

    const churchId = userData?.church?._id || userData?.church;
    if (churchId && typeof churchId === "string") {
      Cookies.set("active_church_id", churchId, { expires: 7 });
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
    setUser(null);
    if (pathname?.startsWith("/admin")) {
      router.push("/admin/login");
    } else {
      router.push("/login");
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
