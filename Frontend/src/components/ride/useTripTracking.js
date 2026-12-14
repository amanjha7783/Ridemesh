import { useEffect, useState } from 'react';
import { rideService } from '../../services/api.js';

const ROUTE_REFRESH_MS = 15_000;

export const useTripTracking = ({ initialRide, storageKey, role, socket }) => {
  const [ride, setRide] = useState(() => {
    if (initialRide) return initialRide;
    try {
      return JSON.parse(sessionStorage.getItem(storageKey));
    } catch {
      return null;
    }
  });
  const [route, setRoute] = useState(null);
  const rideId = ride?._id;
  const completed = ride?.status === 'completed';

  useEffect(() => {
    if (completed) {
      sessionStorage.removeItem(storageKey);
    } else if (rideId) {
      sessionStorage.setItem(storageKey, JSON.stringify(ride));
    }
  }, [ride, rideId, completed, storageKey]);

  useEffect(() => {
    if (!rideId) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    let nextRefresh;

    const applyRide = (snapshot) => {
      if (!signal.aborted && snapshot?._id === rideId) {
        setRide((current) => current?.status === 'completed' ? current : snapshot);
      }
    };
    const refreshRide = async () => {
      try {
        const { data } = await rideService.getRideById(rideId, role, signal);
        applyRide(data);
      } catch {
        // Keep the last confirmed trip details if connectivity drops.
      }
    };
    const refreshRoute = async () => {
      try {
        const { data } = await rideService.getRideRoute(rideId, role, null, signal);
        if (signal.aborted) return;
        setRoute(data);
        if (!completed && data.status === 'completed') await refreshRide();
      } catch {
        // Keep the last available route while the next refresh is pending.
      } finally {
        if (!completed && !signal.aborted) {
          nextRefresh = setTimeout(refreshRoute, ROUTE_REFRESH_MS);
        }
      }
    };

    if (!completed) {
      refreshRide();
      socket?.on('connect', refreshRide);
      socket?.on('ride-ended', applyRide);
      socket?.on('ride:completed', applyRide);
    }
    refreshRoute();

    return () => {
      controller.abort();
      clearTimeout(nextRefresh);
      if (!completed) {
        socket?.off('connect', refreshRide);
        socket?.off('ride-ended', applyRide);
        socket?.off('ride:completed', applyRide);
      }
    };
  }, [rideId, completed, role, socket]);

  return { ride, route, completed, setRide };
};
