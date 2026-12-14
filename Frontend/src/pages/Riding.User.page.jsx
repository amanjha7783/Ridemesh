import { useContext, useEffect, useState } from 'react';
import { CheckCircle2, Home as HomeIcon, Receipt } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SocketContext } from '../context/SocketDataContext.js';
import { UserDataContext } from '../context/UserDataContext.jsx';
import { useDeviceLocation } from '../components/useDeviceLocation.jsx';
import { LiveTracking } from '../components/LiveTracking.jsx';
import {
  AwaitingBackendBanner,
  BrandLogo,
  Button,
  Card,
  Modal,
  useToast,
} from '../components/common/index.js';
import { CaptainCard } from '../components/ride/CaptainCard.jsx';
import { FareSummary } from '../components/ride/FareSummary.jsx';
import { RideStatus } from '../components/ride/RideStatus.jsx';
import { TripTiming } from '../components/ride/TripTiming.jsx';
import { useTripTracking } from '../components/ride/useTripTracking.js';
import { USER_ACTIVE_RIDE_KEY } from '../services/api.js';
import { formatCurrency, formatTripTime } from '../utils/ride.utils.js';

export const RidingLive = () => {
  const { socket, isConnected, connectWithRole } = useContext(SocketContext);
  const { user } = useContext(UserDataContext);
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { ride, route: activeRoute, completed: rideCompleted } = useTripTracking({
    initialRide: location.state?.ride,
    storageKey: USER_ACTIVE_RIDE_KEY,
    role: 'user',
    socket,
  });
  const { coords: userCoords, error: locationError } = useDeviceLocation({
    enableHighAccuracy: true,
    enabled: Boolean(ride && !rideCompleted),
  });
  const [captainLiveLocation, setCaptainLiveLocation] = useState(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [onlinePayError, setOnlinePayError] = useState('');

  useEffect(() => {
    if (!ride) navigate('/home', { replace: true });
  }, [ride, navigate]);

  useEffect(() => {
    if (rideCompleted) {
      setReceiptOpen(true);
      toast.success('You have arrived! Please review your trip summary.');
    }
  }, [rideCompleted, toast]);

  useEffect(() => {
    const uid = ride?.user?._id || user?._id;
    if (!socket || !uid) return undefined;
    connectWithRole?.('user');
    const emitJoin = () => socket.emit('join', { userType: 'user', userId: uid });
    if (socket.connected) emitJoin();
    socket.on('connect', emitJoin);
    return () => socket.off('connect', emitJoin);
  }, [socket, ride?.user?._id, user?._id, connectWithRole]);

  useEffect(() => {
    if (!socket || !ride?._id || rideCompleted) return undefined;

    const handleCaptainLocation = (payload) => {
      if (payload?.rideId && payload.rideId !== ride._id) return;
      const loc =
        payload?.location ||
        (Number.isFinite(payload?.lat) && Number.isFinite(payload?.lng)
          ? { lat: payload.lat, lng: payload.lng }
          : null);
      if (loc) setCaptainLiveLocation(loc);
    };

    socket.on('captain-location', handleCaptainLocation);
    socket.on('ride:captain:location', handleCaptainLocation);

    return () => {
      socket.off('captain-location', handleCaptainLocation);
      socket.off('ride:captain:location', handleCaptainLocation);
    };
  }, [socket, ride?._id, rideCompleted]);

  useEffect(() => {
    const uid = ride?.user?._id || user?._id;
    if (!socket || !isConnected || !uid || !userCoords || rideCompleted) return;
    socket.emit('update-location-user', {
      userId: uid,
      location: { lat: userCoords.lat, lng: userCoords.lng },
    });
  }, [socket, isConnected, ride?.user?._id, user?._id, userCoords, rideCompleted]);

  if (!ride) return null;
  const completedTripTime = rideCompleted
    ? formatTripTime(Date.parse(ride.completedAt) - Date.parse(ride.startedAt))
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F8]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E2E6ED] bg-white px-4">
        <BrandLogo size="sm" />
        <Link
          to="/home"
          onClick={() => sessionStorage.removeItem(USER_ACTIVE_RIDE_KEY)}
          aria-label="Back to home"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E6ED] px-3 py-1.5 text-xs font-bold text-[#17243A] hover:bg-[#F5F6F8]"
        >
          <HomeIcon className="h-4 w-4" />
          <span>Home</span>
        </Link>
      </header>

      <div className="border-b border-[#E2E6ED] bg-white px-3 py-3">
        <TripTiming ride={ride} route={activeRoute} />
      </div>
      <div className="relative h-[46vh] min-h-[260px] w-full">
        <div className="absolute inset-0">
          <LiveTracking
            pickupAddress={ride.pickup}
            destinationAddress={ride.destination}
            pickupCoords={ride.pickupCoords || (activeRoute?.phase === 'PREVIEW' ? activeRoute.origin : null)}
            destinationCoords={ride.destinationCoords || activeRoute?.destination || null}
            userLocation={rideCompleted ? null : userCoords}
            captainLocation={rideCompleted ? null : captainLiveLocation}
            vehicleType={ride.vehicleType || ride.captain?.vehicle?.vehicleType || 'car'}
            routeGeometry={activeRoute?.geometry || null}
            routePhase={activeRoute?.phase || 'TO_DESTINATION'}
            fitAboveSheet={false}
            heightClass="h-full"
            locationError={rideCompleted ? '' : locationError}
          />
        </div>
      </div>

      {rideCompleted && (
        <div className="mx-auto mt-4 w-full max-w-2xl px-4">
          <Card padding="p-5" className="border-[#16A36A]/30 bg-[#16A36A]/10">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-[#16A36A] shrink-0" />
              <div>
                <h1 className="text-lg font-extrabold text-[#17243A]">
                  Ride Completed
                </h1>
                <p className="text-xs text-[#687386]">
                  Payment status: Pending cash settlement (online gateway awaiting backend).
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-4 pb-safe">
        <div className="flex items-center justify-between">
          <RideStatus status={rideCompleted ? 'completed' : 'ongoing'} />
          <span className="text-xs font-semibold text-[#687386]">
            {rideCompleted ? 'Trip finished' : captainLiveLocation ? 'Live Captain location' : 'Waiting for Captain GPS'}
          </span>
        </div>

        <CaptainCard captain={ride.captain} />

        <FareSummary
          pickup={ride.pickup}
          destination={ride.destination}
          fare={ride.fare}
          distanceKm={ride.distance ?? null}
          durationMin={ride.durations ?? null}
          breakdown={ride.fareBreakdown || null}
          passengerCount={ride.passengerCount || null}
        />

        <Button
          fullWidth
          size="lg"
          variant="primary"
          leftIcon={<Receipt className="h-4 w-4" />}
          onClick={() => {
            setOnlinePayError('');
            setReceiptOpen(true);
          }}
        >
          {rideCompleted
            ? `View Receipt & Payment (${formatCurrency(ride.fare)})`
            : `Payment & Receipt (${formatCurrency(ride.fare)})`}
        </Button>
      </main>

      <Modal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        title="Ride Receipt & Payment Status"
        variant="center"
      >
        <div className="space-y-4">
          <AwaitingBackendBanner
            feature="Online Payment Gateway"
            endpointHint="POST /api/payments/create-order & /verify"
          />

          <div className="rounded-2xl border border-[#E2E6ED] bg-[#F5F6F8] p-4 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-[#687386]">Trip Status</span>
              <span className="font-bold text-[#17243A]">
                {rideCompleted ? 'Completed' : 'Ongoing'}
              </span>
            </div>
            {completedTripTime && (
              <div className="flex justify-between">
                <span className="text-[#687386]">Actual trip time</span>
                <span className="font-bold text-[#17243A]">{completedTripTime}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#687386]">Total Fare</span>
              <span className="font-extrabold text-[#17243A]">
                {formatCurrency(ride.fare)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#687386]">Payment Status</span>
              <span className="font-semibold text-[#E7A522]">
                Pending (Pay Cash to Captain)
              </span>
            </div>
          </div>

          {onlinePayError && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC4545]/30 bg-[#DC4545]/10 px-3 py-2 text-xs font-medium text-[#DC4545]"
            >
              {onlinePayError}
            </div>
          )}

          <div className="space-y-2">
            <Button
              fullWidth
              variant="outline"
              onClick={() =>
                setOnlinePayError(
                  'Online payment unavailable: payment order API is not yet implemented on the backend.'
                )
              }
            >
              Pay Online (Unavailable)
            </Button>

            <Button
              fullWidth
              variant="secondary"
              onClick={() => {
                sessionStorage.removeItem(USER_ACTIVE_RIDE_KEY);
                setReceiptOpen(false);
                navigate('/home', { replace: true });
              }}
            >
              Return to Home
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
