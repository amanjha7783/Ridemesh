import { useState, useCallback, useEffect } from 'react';
import { CaptainDataContext } from './UserDataContext.jsx';
import {
  CAPTAIN_ACTIVE_RIDE_KEY,
  CAPTAIN_TOKEN_KEY,
  authService,
  getApiErrorMessage,
} from '../services/api.js';

const CaptainContext = ({ children }) => {
  const [captain, setCaptain] = useState(null);
  const [isloading, setisloading] = useState(() => Boolean(localStorage.getItem(CAPTAIN_TOKEN_KEY)));
  const [error, seterror] = useState(null);

  const updateCaptain = useCallback(async () => {
    const token = localStorage.getItem(CAPTAIN_TOKEN_KEY);
    seterror(null);
    if (!token) {
      setCaptain(null);
      setisloading(false);
      return;
    }
    setisloading(true);
    try {
      const response = await authService.captainProfile();
      if (localStorage.getItem(CAPTAIN_TOKEN_KEY) !== token) return;
      setCaptain(response.data || null);
      if (!response.data) {
        localStorage.removeItem(CAPTAIN_TOKEN_KEY);
      }
    } catch (err) {
      if (localStorage.getItem(CAPTAIN_TOKEN_KEY) !== token) return;
      if ([401, 403].includes(err.response?.status)) {
        localStorage.removeItem(CAPTAIN_TOKEN_KEY);
        setCaptain(null);
      } else {
        seterror(getApiErrorMessage(err, 'Could not load your Captain session.'));
      }
    } finally {
      setisloading(false);
    }
  }, []);

  const logoutCaptain = useCallback(async () => {
    try {
      await authService.captainLogout();
    } catch {
      // Clear the local session even if the server cannot process the logout.
    } finally {
      localStorage.removeItem(CAPTAIN_TOKEN_KEY);
      sessionStorage.removeItem(CAPTAIN_ACTIVE_RIDE_KEY);
      setCaptain(null);
    }
  }, []);

  useEffect(() => {
    updateCaptain();
  }, [updateCaptain]);

  const value = {
    captain,
    setCaptain,
    isloading,
    setisloading,
    error,
    seterror,
    updateCaptain,
    logoutCaptain,
  };

  return (
    <CaptainDataContext.Provider value={value}>
      {children}
    </CaptainDataContext.Provider>
  );
};

export default CaptainContext;
