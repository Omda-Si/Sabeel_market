'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearSession, readStoredUser, saveSession } from '@/lib/api';

const LocaleContext = createContext(null);
const AuthContext = createContext(null);
const CartContext = createContext(null);

export function Providers({ children }) {
  const [locale, setLocale] = useState('en');
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState(null);

  useEffect(() => {
    const stored = window.localStorage.getItem('sabeel_locale');
    if (stored === 'en' || stored === 'ar') setLocale(stored);
    setUser(readStoredUser());
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    window.localStorage.setItem('sabeel_locale', locale);
  }, [locale]);

  async function refreshCart() {
    try {
      const data = await api('/api/v1/cart');
      setCart(data.cart);
    } catch {
      setCart({ items: [], itemCount: 0, subtotalHalalas: 0 });
    }
  }

  useEffect(() => {
    refreshCart();
  }, [user]);

  const auth = useMemo(
    () => ({
      user,
      ready,
      async login(session) {
        saveSession(session);
        setUser(session.user);
        await refreshCart();
      },
      updateUser(nextUser) {
        const refresh = window.localStorage.getItem('sabeel_refresh');
        const access = window.localStorage.getItem('sabeel_access');
        if (access && refresh) {
          saveSession({ accessToken: access, refreshToken: refresh, user: nextUser });
        }
        setUser(nextUser);
      },
      logout() {
        clearSession();
        setUser(null);
      },
    }),
    [user, ready],
  );

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      <AuthContext.Provider value={auth}>
        <CartContext.Provider value={{ cart, setCart, refreshCart }}>
          {children}
        </CartContext.Provider>
      </AuthContext.Provider>
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useCart() {
  return useContext(CartContext);
}
