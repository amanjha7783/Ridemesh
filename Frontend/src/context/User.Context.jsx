import { useState, useEffect, useCallback } from 'react';
import { UserDataContext } from './UserDataContext.jsx';
import {
  USER_ACTIVE_RIDE_KEY,
  USER_TOKEN_KEY,
  authService,
  getApiErrorMessage,
} from '../services/api.js';

const UserContext = ({ children }) => {
  const [user, setuser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem(USER_TOKEN_KEY)));
  const [profileError, setProfileError] = useState('');

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem(USER_TOKEN_KEY);
    setProfileError('');
    if (!token) {
      setuser(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await authService.userProfile();
      if (localStorage.getItem(USER_TOKEN_KEY) !== token) return;
      setuser(data || null);
      if (!data) {
        localStorage.removeItem(USER_TOKEN_KEY);
      }
    } catch (error) {
      if (localStorage.getItem(USER_TOKEN_KEY) !== token) return;
      if ([401, 403].includes(error.response?.status)) {
        localStorage.removeItem(USER_TOKEN_KEY);
        setuser(null);
      } else {
        setProfileError(getApiErrorMessage(error, 'Could not load your RideMesh session.'));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logoutUser = useCallback(async () => {
    try {
      await authService.userLogout();
    } catch {
      // Clear local session even if token was already expired or server unreachable
    } finally {
      localStorage.removeItem(USER_TOKEN_KEY);
      sessionStorage.removeItem(USER_ACTIVE_RIDE_KEY);
      setuser(null);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const value = { user, setuser, isLoading, profileError, loadProfile, logoutUser };

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
};

export default UserContext;
