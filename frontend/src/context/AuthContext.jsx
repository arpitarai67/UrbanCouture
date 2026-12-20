import { createContext, useContext, useEffect, useState } from "react";
import { getApiData, postApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { setSessionExpiredHandler } from "../api/axiosClient";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Let the Axios interceptor tell React "session is over"
  useEffect(() => {
    setSessionExpiredHandler(() => {
      if (userRef.current) {
        toast.error("Your session expired. Please log in again.", { id: "session-expired" });
      }
      setUser(null);
    });
  }, []);

  // Runs once on load: "who am I?"
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await getApiData(apiList.getMe);
        setUser(res.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  // No try/catch: errors propagate to the Login form
  const login = async (data) => {
    const res = await postApiData(apiList.login, data);
    setUser(res.user);
    return res.user;
  };

  // Log out locally even if the server call fails
  const logout = async () => {
    try {
      await postApiData(apiList.logout);
    } catch (error) {
      console.error("Logout failed:", error.message);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);