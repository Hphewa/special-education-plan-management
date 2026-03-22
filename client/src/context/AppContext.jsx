import { createContext, useMemo, useState } from 'react';

export const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [locale, setLocale] = useState('en');

  const value = useMemo(
    () => ({
      locale,
      setLocale,
    }),
    [locale],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
