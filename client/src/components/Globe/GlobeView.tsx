import { useEffect, useRef, useState } from 'react';
import Globe, { type GlobeInstance } from 'globe.gl';
import type { CityNode } from '../../types';
import { categoryColor } from '../../utils/colors';

interface Props {
  cities: CityNode[];
  selectedCityId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

function radius(storyCount: number): number {
  // Log-scaled by story volume. Touch devices get a larger floor + cap so the
  // node is an easy tap target (no hover to help aim).
  const base = 0.45 + Math.log10(storyCount + 1) * 0.35;
  if (IS_TOUCH) return Math.min(0.9 + Math.log10(storyCount + 1) * 0.4, 2.0);
  return Math.min(base, 1.2);
}

// Camera resting state and click-to-focus zoom.
const HOME_POV = { lat: 25, lng: 45, altitude: 2.5 };
const HIDE_DELAY_MS = 220;

// Nodes are drawn in globe-surface degrees, so a fixed radius balloons when you
// zoom in and vanishes when you zoom out. Scale radius by camera altitude
// (relative to the resting view) so on-screen node size stays proportional.
function zoomScale(altitude: number): number {
  const s = altitude / HOME_POV.altitude;
  // Clamp so nodes never get absurdly tiny or huge at the zoom extremes.
  return Math.max(0.35, Math.min(s, 2.2));
}

// Touch devices have no hover: the tooltip must be summoned by a first tap,
// then tapping the tooltip opens the panel.
const IS_TOUCH =
  typeof window !== 'undefined' &&
  (('ontouchstart' in window) || (navigator.maxTouchPoints ?? 0) > 0);

interface ActiveNode {
  city: CityNode;
  x: number;
  y: number;
}

export function GlobeView({ cities, selectedCityId, onSelect, onHover }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeInstance | null>(null);
  const selectedRef = useRef<string | null>(selectedCityId);
  selectedRef.current = selectedCityId;

  // The city whose floating button is currently shown (with screen position).
  const [active, setActive] = useState<ActiveNode | null>(null);
  const activeRef = useRef<CityNode | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  // Current camera-altitude-based radius multiplier (updated as you zoom).
  const zoomRef = useRef<number>(1);

  // Init once.
  useEffect(() => {
    if (!containerRef.current) return;

    const g = new Globe(containerRef.current, { animateIn: true })
      .backgroundColor('rgba(0,0,0,0)')
      .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
      .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
      .showAtmosphere(true)
      .atmosphereColor('rgb(214, 173, 83)') // kinpaku gold halo
      .atmosphereAltitude(0.18)
      .pointsMerge(false)
      .pointLat('lat')
      .pointLng('lng')
      .pointAltitude(0.01)
      .pointRadius((d) => radius((d as CityNode).storyCount) * zoomRef.current)
      .pointColor((d) => {
        const c = d as CityNode;
        const dimmed = selectedRef.current && selectedRef.current !== c.id;
        const col = categoryColor(c.categories[0]);
        return dimmed ? `${col}55` : col;
      })
      // Native tooltip disabled — replaced by the floating React button so it
      // gets a real, stable hit area instead of the tiny node dot.
      .pointLabel(() => '')
      .onPointClick((d) => {
        const c = d as CityNode;
        if (IS_TOUCH) {
          // First tap: stop spinning and reveal the tooltip. A second tap on
          // the tooltip opens the news panel.
          if (hideTimerRef.current !== null) {
            clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
          }
          g.controls().autoRotate = false;
          activeRef.current = c;
          onHover(c.id);
          // Position set by the projection loop.
        } else {
          onSelect(c.id);
        }
      })
      // Tapping/clicking empty globe dismisses the tooltip and resumes spin.
      .onGlobeClick(() => {
        if (selectedRef.current || !activeRef.current) return;
        activeRef.current = null;
        setActive(null);
        onHover(null);
        g.controls().autoRotate = true;
      })
      .onPointHover((d) => {
        const c = d as CityNode | null;
        onHover(c ? c.id : null);

        // While a city is selected (panel open) leave everything to the
        // selection effect.
        if (selectedRef.current) return;

        if (c) {
          // Hover in: cancel any pending hide, stop spinning, and show the
          // floating city button. No camera zoom here — the button has its own
          // hit area, so the pointer never gets "chased" off a moving node.
          if (hideTimerRef.current !== null) {
            clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
          }
          g.controls().autoRotate = false;
          activeRef.current = c;
          // Position is set by the projection loop, pinned to the node.
        } else {
          // Hover out: give the pointer a moment to land on the button before
          // hiding it and resuming rotation.
          if (hideTimerRef.current !== null) clearTimeout(hideTimerRef.current);
          hideTimerRef.current = window.setTimeout(() => {
            hideTimerRef.current = null;
            if (selectedRef.current) return;
            activeRef.current = null;
            setActive(null);
            g.controls().autoRotate = true;
          }, HIDE_DELAY_MS);
        }
      })
      // Pulse rings
      .ringLat('lat')
      .ringLng('lng')
      .ringMaxRadius(3)
      .ringPropagationSpeed(2)
      .ringRepeatPeriod(1400)
      .ringColor((d: object) => {
        const col = categoryColor((d as CityNode).categories[0]);
        return () => col;
      });

    g.pointOfView(HOME_POV, 0);

    // Touch tuning: fingers wobble, so globe.gl flags most taps as "drags" and
    // (by default) drops the click — making nodes feel unresponsive for 1-2s.
    // Allow clicks after a drag and let hover resolve during drag so a tap
    // registers immediately. These kapsule-generated setters aren't in the
    // typings, hence the cast.
    if (IS_TOUCH) {
      const gAny = g as unknown as {
        clickAfterDrag: (v: boolean) => void;
        hoverDuringDrag: (v: boolean) => void;
      };
      gAny.clickAfterDrag?.(true);
      gAny.hoverDuringDrag?.(true);
    }

    const controls = g.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.3;
    controls.enableDamping = true;
    controls.minDistance = 180;
    controls.maxDistance = 600;

    globeRef.current = g;

    // Per-frame: project the active node's lat/lng to screen coords so the
    // tooltip is pinned to the node (covers manual drag/inertia too).
    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);

      // Keep node size proportional to zoom: recompute the altitude-based
      // multiplier and, when it shifts enough, refresh point radii.
      const alt = g.pointOfView().altitude;
      const next = zoomScale(alt);
      if (Math.abs(next - zoomRef.current) > 0.02) {
        zoomRef.current = next;
        g.pointRadius(g.pointRadius());
      }

      const city = activeRef.current;
      if (!city || selectedRef.current) {
        setActive((prev) => (prev ? null : prev));
        return;
      }
      const coords = g.getScreenCoords(city.lat, city.lng, 0.01);
      if (!coords || !Number.isFinite(coords.x) || !Number.isFinite(coords.y)) return;
      setActive((prev) => {
        if (prev && prev.city.id === city.id && prev.x === coords.x && prev.y === coords.y) {
          return prev;
        }
        return { city, x: coords.x, y: coords.y };
      });
    };
    rafRef.current = requestAnimationFrame(tick);

    const onResize = () => {
      if (!containerRef.current) return;
      g.width(containerRef.current.clientWidth);
      g.height(containerRef.current.clientHeight);
    };
    onResize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (hideTimerRef.current !== null) clearTimeout(hideTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      g._destructor?.();
      globeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSelect, onHover]);

  // Feed data.
  useEffect(() => {
    const g = globeRef.current;
    if (!g) return;
    g.pointsData(cities);
    // Rings only on cities with stories.
    g.ringsData(cities.filter((c) => c.storyCount > 0));
  }, [cities]);

  // React to selection: pause rotation, dim others, fly to node.
  useEffect(() => {
    const g = globeRef.current;
    if (!g) return;
    const controls = g.controls();

    // Trigger color re-eval by re-setting accessor.
    g.pointColor(g.pointColor());

    if (selectedCityId) {
      controls.autoRotate = false;
      // Hide the floating button while the panel is open.
      activeRef.current = null;
      setActive(null);
      const city = cities.find((c) => c.id === selectedCityId);
      if (city) g.pointOfView({ lat: city.lat, lng: city.lng, altitude: 1.6 }, 800);
    } else {
      // Panel closed: keep the camera where it is (centered on the node) and
      // simply resume spinning from there — no jump back to the home view.
      controls.autoRotate = true;
    }
  }, [selectedCityId, cities]);

  const openCity = (id: string) => {
    activeRef.current = null;
    setActive(null);
    onSelect(id);
  };

  return (
    <div ref={containerRef} className="absolute inset-0">
      {active && (
        // Positioning wrapper: anchors the tooltip's bottom-center to the node.
        // Kept separate from any animated transform so centering isn't clobbered.
        <div
          className="pointer-events-none absolute z-20"
          style={{
            left: active.x,
            top: active.y - 16,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <button
            onClick={() => openCity(active.city.id)}
            onMouseEnter={() => {
              if (hideTimerRef.current !== null) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
              }
            }}
            onMouseLeave={() => {
              if (hideTimerRef.current !== null) clearTimeout(hideTimerRef.current);
              hideTimerRef.current = window.setTimeout(() => {
                hideTimerRef.current = null;
                if (selectedRef.current) return;
                activeRef.current = null;
                setActive(null);
                if (globeRef.current) globeRef.current.controls().autoRotate = true;
              }, HIDE_DELAY_MS);
            }}
            className="pointer-events-auto relative block rounded-sm border border-hairline-gold bg-lacquer-deep/80 px-3 py-2 text-left shadow-setback backdrop-blur-sm transition-colors hover:border-kinpaku"
            style={{ animation: 'tipIn 0.18s cubic-bezier(0.2,0.8,0.2,1) both' }}
          >
            <div
              className="font-mono text-[10px] uppercase tracking-[0.18em]"
              style={{ color: categoryColor(active.city.categories[0]) }}
            >
              {active.city.country}
            </div>
            <div className="text-[15px] font-medium leading-tight text-champagne">
              {active.city.name}
            </div>
            <div className="mt-0.5 font-mono text-[10px] tracking-[0.14em] text-patina">
              {active.city.storyCount} STORIES →
            </div>
            {/* pointer stem centered on the node */}
            <span
              className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border-b border-r border-hairline-gold bg-lacquer-deep"
              aria-hidden="true"
            />
          </button>
        </div>
      )}
    </div>
  );
}
