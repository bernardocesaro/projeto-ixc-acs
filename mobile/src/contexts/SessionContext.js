import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { setAuthToken, setUnauthorizedHandler } from '../services/api';
import {
  clearSession,
  getSession,
  getTermsAcceptedAt,
  saveSession,
  saveTermsAcceptedAt,
} from '../services/storage';

const SessionContext = createContext(null);

// Guarda o estado global do app: termos aceitos e cliente logado.
// As telas usam o hook useSession() para ler e alterar esse estado.
export function SessionProvider({ children }) {
  const [isLoading, setIsLoading] = useState(true);
  const [termsAcceptedAt, setTermsAcceptedAt] = useState(null);
  const [session, setSession] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Ao abrir o app, recupera o que já estava salvo no aparelho
  useEffect(() => {
    async function loadStoredState() {
      const [storedTerms, storedSession] = await Promise.all([
        getTermsAcceptedAt(),
        getSession(),
      ]);
      setTermsAcceptedAt(storedTerms);
      setSession(storedSession);
      setAuthToken(storedSession?.token);
      setIsLoading(false);
    }
    loadStoredState();
  }, []);

  const acceptTerms = useCallback(async () => {
    const now = new Date().toISOString();
    await saveTermsAcceptedAt(now);
    setTermsAcceptedAt(now);
  }, []);

  const signIn = useCallback(async (newSession) => {
    await saveSession(newSession);
    setAuthToken(newSession.token);
    setSessionExpired(false);
    setSession(newSession);
  }, []);

  const signOut = useCallback(async () => {
    await clearSession();
    setAuthToken(null);
    setSession(null);
  }, []);

  // Quando a API recusa o token (sessão expirada), desloga e avisa na tela de login
  useEffect(() => {
    setUnauthorizedHandler(async () => {
      setSessionExpired(true);
      await signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const value = useMemo(
    () => ({ isLoading, termsAcceptedAt, session, sessionExpired, acceptTerms, signIn, signOut }),
    [isLoading, termsAcceptedAt, session, sessionExpired, acceptTerms, signIn, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession precisa estar dentro de <SessionProvider>');
  }
  return context;
}
