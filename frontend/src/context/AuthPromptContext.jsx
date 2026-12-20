import { createContext, useCallback, useContext, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import LoginPromptModal from "../components/LoginPromptModal";

const AuthPromptContext = createContext(null);

export function AuthPromptProvider({ children }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [prompt, setPrompt] = useState(null); // { message, redirectTo } or null

  const requireAuth = useCallback(
    ({ message = "Please log in to continue.", redirectTo } = {}) => {
      // While /auth/me is still loading we don't know yet, so let the action through
      if (user || loading) return true;
      setPrompt({
        message,
        redirectTo: redirectTo ?? location.pathname + location.search,
      });
      return false;
    },
    [user, loading, location]
  );

  const close = useCallback(() => setPrompt(null), []);

  const goToLogin = () => {
    const [pathname, query] = prompt.redirectTo.split("?");
    setPrompt(null);
    // Same shape ProtectedRoute uses, so GuestRoute sends them back after login
    navigate("/login", {
      state: { from: { pathname, search: query ? `?${query}` : "" } },
    });
  };

  return (
    <AuthPromptContext.Provider value={{ requireAuth }}>
      {children}
      {prompt && (
        <LoginPromptModal message={prompt.message} onLogin={goToLogin} onCancel={close} />
      )}
    </AuthPromptContext.Provider>
  );
}

export const useAuthPrompt = () => useContext(AuthPromptContext);