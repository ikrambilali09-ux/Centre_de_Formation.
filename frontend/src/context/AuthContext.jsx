import { createContext, useContext, useState } from 'react';

const AuthContext = createContext();
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')));

  const connecter = ({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
  };
  const deconnecter = () => {
    localStorage.clear();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, connecter, deconnecter }}>{children}</AuthContext.Provider>;
}
