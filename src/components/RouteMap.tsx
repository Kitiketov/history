"use client";

import { useEffect, useRef } from "react";
import {
  divIcon,
  layerGroup,
  map as createLeafletMap,
  marker as createLeafletMarker,
  polyline,
  tileLayer,
} from "leaflet";
import type {
  LayerGroup,
  LatLngBoundsExpression,
  Map as LeafletMap,
  PathOptions,
} from "leaflet";
import type { HistoricalRoute, RouteEvent } from "@/data/routes";
import { getRouteColor } from "@/lib/routeColors";

export type VisibleRoute = {
  route: HistoricalRoute;
  events: RouteEvent[];
};

type RouteMapProps = {
  routes: VisibleRoute[];
  selectedRouteId: string | undefined;
  selectedEventId: string | undefined;
  boundsKey: string;
  onSelectEvent: (routeId: string, eventId: string) => void;
};

type LeafletContainer = HTMLDivElement & {
  _leaflet_id?: number;
};

const eventTypeTitle: Record<RouteEvent["type"], string> = {
  город: "Город",
  битва: "Битва",
  договор: "Договор",
  реформа: "Реформа",
  поход: "Поход",
  восстание: "Восстание",
  "торговый узел": "Торговый узел",
  "политическое событие": "Событие",
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function resetLeafletContainer(container: LeafletContainer) {
  delete container._leaflet_id;
}

function eventTypeSvg(type: RouteEvent["type"]) {
  const common = `fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" viewBox="0 0 24 24"`;

  if (type === "битва") {
    return `<svg ${common}><path d="M5 19 19 5"/><path d="m15 5 4 4"/><path d="M19 19 5 5"/><path d="m9 5-4 4"/></svg>`;
  }

  if (type === "восстание") {
    return `<svg ${common}><path d="M12 21c4-1.2 6-4 6-7.4 0-3.1-2.1-5.2-4.4-7.5-.2 2-.9 3.6-2.5 5 .1-2.9-1.1-5.1-3.5-7.1.3 3.7-2.4 5.3-2.4 9.5 0 3.5 3 6.5 6.8 7.5Z"/><path d="M12 21c2-.9 3-2.4 3-4.4 0-1.7-1-3-2.4-4.4-.2 1.3-.8 2.3-1.9 3.1.1-1.6-.5-2.9-1.8-4.1.1 2.4-1.3 3.5-1.3 5.8 0 2 1.8 3.4 4.4 4Z"/></svg>`;
  }

  if (type === "торговый узел") {
    return `<svg ${common}><path d="M12 4v16"/><path d="M7 8h10"/><path d="m8 8-3 7h6L8 8Z"/><path d="m16 8-3 7h6l-3-7Z"/><path d="M8 20h8"/></svg>`;
  }

  if (type === "договор") {
    return `<svg ${common}><path d="M7 4h8l3 3v13H7V4Z"/><path d="M15 4v4h4"/><path d="M10 11h5"/><path d="M10 15h5"/></svg>`;
  }

  if (type === "реформа") {
    return `<svg ${common}><circle cx="12" cy="12" r="3"/><path d="M12 3v3"/><path d="M12 18v3"/><path d="m4.2 7.5 2.6 1.5"/><path d="m17.2 15 2.6 1.5"/><path d="m19.8 7.5-2.6 1.5"/><path d="m6.8 15-2.6 1.5"/></svg>`;
  }

  if (type === "поход") {
    return `<svg ${common}><path d="M5 20V5"/><path d="M5 6h10l-2 4 2 4H5"/><path d="M9 20h8"/></svg>`;
  }

  if (type === "политическое событие") {
    return `<svg ${common}><path d="m12 4 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L12 4Z"/></svg>`;
  }

  return `<svg ${common}><path d="M5 20h14"/><path d="M7 20V9l5-4 5 4v11"/><path d="M10 20v-5h4v5"/><path d="M9 11h1"/><path d="M14 11h1"/></svg>`;
}

function routeMarkerIcon({
  event,
  isActive,
  isDimmed,
  isSelectedRoute,
  route,
}: {
  event: RouteEvent;
  isActive: boolean;
  isDimmed: boolean;
  isSelectedRoute: boolean;
  route: HistoricalRoute;
}) {
  const size = isActive ? 38 : isSelectedRoute ? 31 : 25;
  const opacity = isDimmed ? 0.26 : 1;
  const typeTitle = escapeHtml(eventTypeTitle[event.type]);
  const routeColor = getRouteColor(route);

  return divIcon({
    className: "",
    html: `<div class="route-marker ${
      isActive ? "route-marker-active" : ""
    }" style="--route-color:${routeColor};--marker-opacity:${opacity};width:${size}px;height:${size}px" title="${typeTitle}">${
      eventTypeSvg(event.type)
    }</div>`,
    iconAnchor: [size / 2, size / 2],
    iconSize: [size, size],
    tooltipAnchor: [0, -size / 2],
  });
}

function addDirectionArrow({
  from,
  isDimmed,
  isSelectedRoute,
  map,
  routeColor,
  routesLayer,
  to,
}: {
  from: RouteEvent;
  isDimmed: boolean;
  isSelectedRoute: boolean;
  map: LeafletMap;
  routeColor: string;
  routesLayer: LayerGroup;
  to: RouteEvent;
}) {
  const fromPoint = map.latLngToLayerPoint(from.coordinates);
  const toPoint = map.latLngToLayerPoint(to.coordinates);
  const deltaX = toPoint.x - fromPoint.x;
  const deltaY = toPoint.y - fromPoint.y;
  const segmentLength = Math.hypot(deltaX, deltaY);

  if (segmentLength < 44) {
    return;
  }

  const unitX = deltaX / segmentLength;
  const unitY = deltaY / segmentLength;
  const perpendicularX = -unitY;
  const perpendicularY = unitX;
  const arrowLength = isSelectedRoute ? 14 : 11;
  const arrowWidth = isSelectedRoute ? 5.5 : 4.5;
  const opacity = isDimmed ? 0.12 : isSelectedRoute ? 0.98 : 0.76;
  const tipPoint = fromPoint.add(toPoint.subtract(fromPoint).multiplyBy(0.56));
  const basePoint = tipPoint.subtract([unitX * arrowLength, unitY * arrowLength]);
  const leftPoint = basePoint.add([
    perpendicularX * arrowWidth,
    perpendicularY * arrowWidth,
  ]);
  const rightPoint = basePoint.subtract([
    perpendicularX * arrowWidth,
    perpendicularY * arrowWidth,
  ]);

  polyline(
    [
      map.layerPointToLatLng(leftPoint),
      map.layerPointToLatLng(tipPoint),
      map.layerPointToLatLng(rightPoint),
    ],
    {
      className: "route-direction-arrow",
      color: routeColor,
      interactive: false,
      lineCap: "round",
      lineJoin: "round",
      opacity,
      weight: isSelectedRoute ? 3.2 : 2.5,
    },
  ).addTo(routesLayer);
}

function getSelectedEvent(
  routes: VisibleRoute[],
  selectedEventId: string | undefined,
) {
  return routes
    .flatMap(({ events }) => events)
    .find((event) => event.id === selectedEventId);
}

export function RouteMap({
  routes,
  selectedRouteId,
  selectedEventId,
  boundsKey,
  onSelectEvent,
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const routesLayerRef = useRef<LayerGroup | null>(null);
  const lastBoundsKeyRef = useRef<string | undefined>(undefined);
  const onSelectEventRef = useRef(onSelectEvent);
  const selectedEvent = getSelectedEvent(routes, selectedEventId);

  useEffect(() => {
    onSelectEventRef.current = onSelectEvent;
  }, [onSelectEvent]);

  useEffect(() => {
    const container = containerRef.current as LeafletContainer | null;

    if (!container || mapRef.current) {
      return;
    }

    resetLeafletContainer(container);

    const map = createLeafletMap(container, {
      center: [50.5, 58],
      maxZoom: 9,
      minZoom: 2.25,
      scrollWheelZoom: true,
      zoom: 2.5,
      zoomControl: false,
      zoomSnap: 0.25,
    });
    const routesLayer = layerGroup().addTo(map);
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(() => map.invalidateSize());

    tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: "abcd",
    }).addTo(map);

    resizeObserver?.observe(container);
    mapRef.current = map;
    routesLayerRef.current = routesLayer;

    return () => {
      resizeObserver?.disconnect();
      routesLayer.clearLayers();
      map.remove();
      resetLeafletContainer(container);
      mapRef.current = null;
      routesLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const routesLayer = routesLayerRef.current;
    const map = mapRef.current;

    if (!routesLayer || !map) {
      return;
    }

    routesLayer.clearLayers();

    routes.forEach(({ route, events }) => {
      const isSelectedRoute = route.id === selectedRouteId;
      const isDimmed = Boolean(selectedRouteId) && !isSelectedRoute;
      const routeColor = getRouteColor(route);
      const lineOptions: PathOptions = {
        color: routeColor,
        opacity: isDimmed ? 0.1 : 0.95,
        weight: isSelectedRoute ? 5 : 2,
      };

      if (events.length > 1) {
        polyline(
          events.map((event) => event.coordinates),
          lineOptions,
        ).addTo(routesLayer);

        events.slice(0, -1).forEach((event, index) =>
          addDirectionArrow({
            from: event,
            isDimmed,
            isSelectedRoute,
            map,
            routeColor,
            routesLayer,
            to: events[index + 1],
          }),
        );
      }

      events.forEach((event) => {
        const isActive =
          route.id === selectedRouteId && event.id === selectedEventId;
        const marker = createLeafletMarker(event.coordinates, {
          icon: routeMarkerIcon({
            event,
            isActive,
            isDimmed,
            isSelectedRoute,
            route,
          }),
        });

        marker
          .bindTooltip(
            `<span class="font-bold" style="color:${routeColor}">${escapeHtml(
              route.title,
            )}</span><br />${escapeHtml(event.place)} · ${escapeHtml(
              eventTypeTitle[event.type],
            )}`,
            {
              direction: "top",
              offset: [0, -10],
              opacity: 0.96,
            },
          )
          .on("click", () => onSelectEventRef.current(route.id, event.id))
          .addTo(routesLayer);
      });
    });
  }, [routes, selectedEventId, selectedRouteId]);

  useEffect(() => {
    const map = mapRef.current;
    const shouldFitBounds = lastBoundsKeyRef.current !== boundsKey;

    lastBoundsKeyRef.current = boundsKey;

    if (!shouldFitBounds) {
      return;
    }

    const points = routes.flatMap((route) =>
      route.events.map((event) => event.coordinates),
    );

    if (!map || points.length === 0) {
      return;
    }

    map.fitBounds(points as LatLngBoundsExpression, {
      maxZoom: 4,
      padding: [86, 86],
    });
  }, [boundsKey, routes]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !selectedEvent) {
      return;
    }

    map.panTo(selectedEvent.coordinates, {
      animate: true,
      duration: 0.85,
      easeLinearity: 0.22,
    });
  }, [selectedEvent]);

  return (
    <div
      className="h-full min-h-[420px] w-full rounded-[2rem]"
      ref={containerRef}
    />
  );
}
