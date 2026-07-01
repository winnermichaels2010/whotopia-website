import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
} from "firebase/auth";
import { auth } from "../firebase";
import { AuthContext } from "./AuthContext";
import { signup as libSignup, login as libLogin, googleSignIn as libGoogle, logout as libLogout } from "../lib/auth";

export function AuthProvider({ children }) { // eslint-disable-line react/prop-types
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => setLoading(false), 5000);
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      clearTimeout(timeout);
      setUser(user);
      setLoading(false);
    }, (error) => {
      clearTimeout(timeout);
      console.error("Auth state error:", error);
      setLoading(false);
    });
    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  function signup(email, password, username) {
    return libSignup(email, password, username).then((cred) => {
      setUser(cred.user);
      return cred;
    });
  }

  function login(email, password) {
    return libLogin(email, password);
  }

  function googleSignIn() {
    return libGoogle();
  }

  function logout() {
    return libLogout();
  }

  const value = { user, loading, signup, login, googleSignIn, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
