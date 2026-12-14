import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { UserDataContext } from './UserDataContext.jsx';
import { USER_TOKEN_KEY } from '../services/api.js';
import { ErrorState, Loader } from '../components/common/States.jsx';

export const UserProtectedWrapper = ({ children }) => {
  const token = localStorage.getItem(USER_TOKEN_KEY);
  const location = useLocation();
  const { user, isLoading, profileError, loadProfile } = useContext(UserDataContext);

  if (!token) {
    return (
      <Navigate
        to="/user-login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (isLoading && !user) {
    return <Loader fullScreen label="Loading your RideMesh session..." />;
  }

  if (!isLoading && !user) {
    if (profileError) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#F5F6F8] px-4">
          <ErrorState title="Could not load your session" message={profileError} onRetry={loadProfile} />
        </div>
      );
    }
    return (
      <Navigate
        to="/user-login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
};
