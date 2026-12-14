import rideMeshVehicles from '../../assests/ridemesh-vehicles.png';

export const RideMeshPhoto = ({ compact = false }) => (
  <figure
    className={
      compact
        ? 'mx-auto mb-5 w-full max-w-44'
        : 'rounded-2xl border border-[#E2E6ED] bg-white p-3 text-[#17243A] shadow-rm-sm'
    }
  >
    <div className="relative aspect-[574/430] overflow-hidden rounded-xl bg-[#F5F6F8]">
      {/* Frame the photo within the original attachment, starting at pixel (47, 64). */}
      <img
        src={rideMeshVehicles}
        alt="A RideMesh bike, auto-rickshaw, and cab on a city road"
        width={727}
        height={551}
        className="absolute left-[calc(-47/574*100%)] top-[calc(-64/430*100%)] h-auto w-[calc(727/574*100%)] max-w-none"
      />
    </div>

    {!compact && (
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-1 pt-3 text-xs font-bold sm:text-sm">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#FFC928]" />
          Quick, affordable rides at your doorstep
        </span>
        <span className="shrink-0 rounded-full bg-[#17243A] px-2.5 py-1 text-[11px] uppercase tracking-wide text-[#FFC928]">
          Bike · Auto · Cab
        </span>
      </figcaption>
    )}
  </figure>
);
