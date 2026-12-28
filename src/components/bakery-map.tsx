import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export interface MapCenter {
  lat: number;
  lon: number;
}

/** An interactive street map. It shows the searched area only: there are no bakery pins until real listings exist. */
export default function BakeryMap({ center }: { center: MapCenter | null }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const area = useRef<L.Circle | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { zoomControl: true, attributionControl: true }).setView(
      [30, 5],
      2,
    );
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      area.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    area.current?.remove();
    area.current = null;
    if (!center) {
      m.setView([30, 5], 2);
      return;
    }
    m.setView([center.lat, center.lon], 12);
    area.current = L.circle([center.lat, center.lon], {
      radius: 1500,
      color: "#5a1626",
      weight: 1,
      fillColor: "#c9a45c",
      fillOpacity: 0.18,
    }).addTo(m);
  }, [center]);

  return (
    <div ref={el} role="application" aria-label="Map of the searched area" className="size-full" />
  );
}
