import { AppProvider } from '../context/AppContext';
import { AuthProvider } from '../context/AuthContext';

function AppProviders({ children }) {
  return (
    <AppProvider>
      <AuthProvider>{children}</AuthProvider>
    </AppProvider>
  );
}

export default AppProviders;
