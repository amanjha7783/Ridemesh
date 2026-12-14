import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { CaptainDataContext } from './UserDataContext.jsx';
import { CAPTAIN_TOKEN_KEY } from '../services/api.js';
import { ErrorState, Loader } from '../components/common/States.jsx';

export const CaptainProtectedWrapper = ({ children }) => {
  const token = localStorage.getItem(CAPTAIN_TOKEN_KEY);
  const location = useLocation();
  const { captain, isloading, error, updateCaptain } = useContext(CaptainDataContext);

  if (!token) {
    return (
      <Navigate
        to="/captain-login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (isloading && !captain) {
    return <Loader fullScreen label="Loading Captain session..." />;
  }

  if (!isloading && !captain) {
    if (error) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#F5F6F8] px-4">
          <ErrorState title="Could not load your session" message={error} onRetry={updateCaptain} />
        </div>
      );
    }
    return (
      <Navigate
        to="/captain-login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
};
