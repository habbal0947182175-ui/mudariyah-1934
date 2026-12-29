import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { restGetDocWithAuth } from '../lib/firestoreRestFallback';
import { PRIMARY_ADMIN_EMAIL } from '../types/content';
import { isValidAdminEmail, isValidDocId, normalizeAdminEmail } from '../lib/validation';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  adminCheckDone: boolean;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsPrimaryAdmin(false);
        setIsAdmin(false);
        setAdminCheckDone(true);
        return;
      }

      const normalizedEmail = nextUser.email ? normalizeAdminEmail(nextUser.email) : '';
      const verifiedPrimary =
        nextUser.emailVerified && normalizedEmail === PRIMARY_ADMIN_EMAIL.toLowerCase();
      if (verifiedPrimary) {
        setIsPrimaryAdmin(true);
        setIsAdmin(true);
        setAdminCheckDone(true);
        return;
      }

      setIsPrimaryAdmin(false);
      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setAdminCheckDone(true);
        return;
      }

      setAdminCheckDone(false);
      try {
        const idToken = await nextUser.getIdToken();
        let authorized = false;

        if (normalizedEmail && isValidAdminEmail(normalizedEmail)) {
          try {
            const emailDoc = await restGetDocWithAuth<{ email?: string }>(
              `adminEmails/${encodeURIComponent(normalizedEmail)}`,
              idToken
            );
            if (emailDoc) authorized = true;
          } catch {
            // Continue to check legacy UID admin doc
          }
        }

        if (!authorized && isValidDocId(nextUser.uid)) {
          const adminDoc = await restGetDocWithAuth<{ label?: string }>(
            `admins/${nextUser.uid}`,
            idToken
          );
          if (adminDoc) authorized = true;
        }

        setIsAdmin(authorized);
      } catch {
        setIsAdmin(false);
      } finally {
        setAdminCheckDone(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('تم حظر نافذة تسجيل الدخول من المتصفح. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجددًا.');
        return;
      }
      setAuthError('تعذّر إتمام تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.');
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('تعذّر تسجيل الخروج حاليًا.');
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        adminCheckDone,
        isAdmin,
        isPrimaryAdmin,
        authError,
        clearAuthError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
