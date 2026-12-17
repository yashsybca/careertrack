import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client.js";

const AuthContext = createContext(null);
const TOKEN_KEY = "careertrack_token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      setUser(null);
      return undefined;
    }

    let isCurrent = true;
    setIsLoading(true);
    setSessionError("");

    api
      .get("/auth/me")
      .then(({ data }) => {
        if (isCurrent) setUser(data.user);
      })
      .catch((error) => {
        if (!isCurrent) return;

        if (error.response?.status === 401 || error.response?.status === 404) {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
          return;
        }

        setSessionError(
          "We couldn't verify your session. Check that the backend is running, then reload.",
        );
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [token]);

  async function authenticate(endpoint, credentials) {
    const { data } = await api.post(endpoint, credentials);
    sessionStorage.setItem(TOKEN_KEY, data.token);
    setSessionError("");
    setUser(data.user);
    setToken(data.token);
  }

  function register(credentials) {
    return authenticate("/auth/register", credentials);
  }

  function login(credentials) {
    return authenticate("/auth/login", credentials);
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setSessionError("");
  }

  return (
    <AuthContext.Provider
      value={{ user, isLoading, sessionError, register, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}
