import { useEffect, useState } from 'react';
import { formatDuration, formatTripTime } from '../../utils/ride.utils.js';

export const TripTiming = ({ ride, route }) => {
  const start = Date.parse(ride.startedAt);
  const finish = Date.parse(ride.completedAt);
  const completed = ride.status === 'completed';
  const running = ride.status === 'ongoing' && Number.isFinite(start);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!running) return undefined;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [running, start]);

  const elapsed = running ? Math.max(0, now - start) : finish - start;
  const estimate = ride.fareBreakdown?.durationMin ?? ride.durations ?? null;
  const remaining = route?.phase === 'TO_DESTINATION' ? route.etaMinutes : null;
  const remainingDistance = route?.phase === 'TO_DESTINATION' ? route.distanceKm : null;
  const arrivalTime = Number.isFinite(finish)
    ? new Date(finish).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : null;
  const arrivalValue = completed ? arrivalTime : remaining == null ? null : formatDuration(remaining);

  return (
    <dl aria-label="Trip timing" className="mx-auto grid w-full max-w-2xl grid-cols-3 divide-x divide-[#E2E6ED] text-center">
      <div className="px-1.5">
        <dt className="text-xs font-medium text-[#687386]">Estimated trip</dt>
        <dd className="mt-0.5 text-sm font-bold text-[#17243A] sm:text-base">
          {estimate == null ? 'Unavailable' : formatDuration(estimate)}
        </dd>
      </div>
      <div className="px-1.5">
        <dt className="text-xs font-medium text-[#687386]">{completed ? 'Arrived at' : 'Time left'}</dt>
        <dd className="mt-0.5 text-sm font-bold text-[#17243A] sm:text-base">
          {arrivalValue ?? 'Unavailable'}
        </dd>
        {!completed && remainingDistance != null && (
          <dd className="text-xs text-[#687386]">{remainingDistance} km left</dd>
        )}
      </div>
      <div className="px-1.5">
        <dt className="text-xs font-medium text-[#687386]">{completed ? 'Actual trip time' : 'Elapsed time'}</dt>
        <dd className="mt-0.5 text-sm font-bold tabular-nums text-[#17243A] sm:text-base" role={running ? 'timer' : undefined}>
          {formatTripTime(elapsed) ?? 'Unavailable'}
        </dd>
      </div>
    </dl>
  );
};
