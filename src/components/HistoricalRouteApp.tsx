"use client";

import dynamic from "next/dynamic";
import { useDeferredValue, useState, useTransition } from "react";
import {
  categoryLabels,
  historicalRoutes,
  routeCategories,
  routePeriods,
  type EventType,
  type HistoricalRoute,
  type RouteCategory,
  type RouteEvent,
  type RoutePeriod,
} from "@/data/routes";
import { getRouteColor } from "@/lib/routeColors";

const RouteMap = dynamic(
  () => import("@/components/RouteMap").then((module) => module.RouteMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[560px] items-center justify-center rounded-[1.35rem] border border-sky-100 bg-sky-50 text-sm font-bold text-slate-500">
        Загружаем карту маршрутов...
      </div>
    ),
  },
);

type PeriodFilter = RoutePeriod | "all";
type FocusState = {
  routeId: string | undefined;
  eventId: string | undefined;
};
type TimelineEventItem = {
  route: HistoricalRoute;
  event: RouteEvent;
};

const typeLabels: Record<EventType, string> = {
  город: "Город",
  битва: "Битва",
  договор: "Договор",
  реформа: "Реформа",
  поход: "Поход",
  восстание: "Восстание",
  "торговый узел": "Торговый узел",
  "политическое событие": "Событие",
};

const typeTone: Record<EventType, string> = {
  город: "bg-sky-50 text-sky-700 ring-sky-100",
  битва: "bg-orange-50 text-orange-700 ring-orange-100",
  договор: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  реформа: "bg-blue-50 text-blue-700 ring-blue-100",
  поход: "bg-orange-50 text-orange-700 ring-orange-100",
  восстание: "bg-green-50 text-green-700 ring-green-100",
  "торговый узел": "bg-cyan-50 text-cyan-700 ring-cyan-100",
  "политическое событие": "bg-slate-100 text-slate-700 ring-slate-200",
};

function CompassLogo() {
  return (
    <svg
      aria-hidden="true"
      className="size-14 shrink-0 text-sky-400"
      fill="none"
      viewBox="0 0 64 64"
    >
      <path
        d="M32 5v54M5 32h54M32 10c9 12 13 16 22 22-9 6-13 10-22 22C23 42 19 38 10 32c9-6 13-10 22-22Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <circle cx="32" cy="32" r="9" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

function CategoryIcon({ category }: { category: RouteCategory }) {
  const commonProps = {
    "aria-hidden": true,
    className: "size-7 shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 2.2,
    viewBox: "0 0 32 32",
  };

  if (category === "походы") {
    return (
      <svg {...commonProps}>
        <g transform="translate(0 32) scale(1 -1)">
          <path d="M6 26 26 6" />
          <path d="m22 4 6 6" />
          <path d="m20 8 4 4" />
          <path d="m8 24-4 4" />
          <path d="M26 26 6 6" />
          <path d="m10 4-6 6" />
          <path d="m12 8-4 4" />
          <path d="m24 24 4 4" />
          <path d="M12 20 9 23" />
          <path d="m20 20 3 3" />
        </g>
      </svg>
    );
  }

  if (category === "восстания") {
    return (
      <svg {...commonProps}>
        <path d="M16 28c5.2-1.6 8-5.2 8-10.1 0-4.6-3.1-7.6-6.3-10.8-.3 3-1.4 5.2-3.7 7.1.2-4.1-1.6-7.3-5-10.2.4 5.2-3.3 7.4-3.3 13.3C5.7 22.2 10.2 26.7 16 28Z" />
        <path d="M16 28c2.8-1.2 4.3-3.4 4.3-6.1 0-2.5-1.5-4.4-3.4-6.4-.3 1.9-1.1 3.3-2.7 4.4.1-2.2-.8-4.1-2.6-5.8.1 3.3-1.9 4.8-1.9 8.1 0 2.8 2.6 5 6.3 5.8Z" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <path d="M16 5v22" />
      <path d="M9 10h14" />
      <path d="M11 10 6 20" />
      <path d="M11 10 16 20" />
      <path d="M6 20h10c-.7 2.4-2.3 3.7-5 3.7S6.7 22.4 6 20Z" />
      <path d="m21 10-5 10" />
      <path d="m21 10 5 10" />
      <path d="M16 20h10c-.7 2.4-2.3 3.7-5 3.7s-4.3-1.3-5-3.7Z" />
      <path d="M11 27h10" />
    </svg>
  );
}

type UiIconName =
  | "map"
  | "categories"
  | "clock"
  | "star"
  | "settings"
  | "cap";

function UiIcon({ name }: { name: UiIconName }) {
  const commonProps = {
    "aria-hidden": true,
    className: "size-6",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 2.2,
    viewBox: "0 0 24 24",
  };

  if (name === "map") {
    return (
      <svg {...commonProps}>
        <path d="m3 6 5-2 8 2 5-2v14l-5 2-8-2-5 2V6Z" />
        <path d="M8 4v14" />
        <path d="M16 6v14" />
      </svg>
    );
  }

  if (name === "categories") {
    return (
      <svg {...commonProps}>
        <path d="m12 3 8 4-8 4-8-4 8-4Z" />
        <path d="m4 12 8 4 8-4" />
        <path d="m4 17 8 4 8-4" />
      </svg>
    );
  }

  if (name === "clock") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }

  if (name === "star") {
    return (
      <svg {...commonProps}>
        <path d="m12 3 2.7 5.7 6.3.8-4.6 4.4 1.2 6.1L12 17l-5.6 3 1.2-6.1L3 9.5l6.3-.8L12 3Z" />
      </svg>
    );
  }

  if (name === "settings") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2 3.4-.2-.1a1.7 1.7 0 0 0-2 .2 1.7 1.7 0 0 0-.8 1.7V22H9.2v-.2a1.7 1.7 0 0 0-.8-1.7 1.7 1.7 0 0 0-2-.2l-.2.1-2-3.4.1-.1A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3 14H2v-4h1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 2-3.4.2.1a1.7 1.7 0 0 0 2-.2 1.7 1.7 0 0 0 .8-1.7V2h5.6v.2a1.7 1.7 0 0 0 .8 1.7 1.7 1.7 0 0 0 2 .2l.2-.1 2 3.4-.1.1a1.7 1.7 0 0 0-.3 1.9A1.7 1.7 0 0 0 21 10h1v4h-1a1.7 1.7 0 0 0-1.6 1Z" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <path d="m3 8 9-4 9 4-9 4-9-4Z" />
      <path d="M7 10.2v4.3c0 1.8 2.2 3.3 5 3.3s5-1.5 5-3.3v-4.3" />
      <path d="M21 8v6" />
    </svg>
  );
}

function ChevronIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="m6 9 6 6 6-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
      />
    </svg>
  );
}

function SidebarToggleIcon({
  collapsed,
  className = "size-5",
}: {
  collapsed: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d={collapsed ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
      />
    </svg>
  );
}

function EventTypeBadge({ type }: { type: EventType }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ring-1 ${typeTone[type]}`}
    >
      {typeLabels[type]}
    </span>
  );
}

function EventIcon({ type }: { type: EventType }) {
  const commonProps = {
    "aria-hidden": true,
    className: "size-5",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 2.2,
    viewBox: "0 0 24 24",
  };

  if (type === "битва") {
    return (
      <svg {...commonProps}>
        <g transform="translate(0 24) scale(1 -1)">
          <path d="M5 19 19 5" />
          <path d="m15 5 4 4" />
          <path d="M19 19 5 5" />
          <path d="m9 5-4 4" />
        </g>
      </svg>
    );
  }

  if (type === "восстание") {
    return (
      <svg {...commonProps}>
        <path d="M12 21c4-1.2 6-4 6-7.4 0-3.1-2.1-5.2-4.4-7.5-.2 2-.9 3.6-2.5 5 .1-2.9-1.1-5.1-3.5-7.1.3 3.7-2.4 5.3-2.4 9.5 0 3.5 3 6.5 6.8 7.5Z" />
        <path d="M12 21c2-.9 3-2.4 3-4.4 0-1.7-1-3-2.4-4.4-.2 1.3-.8 2.3-1.9 3.1.1-1.6-.5-2.9-1.8-4.1.1 2.4-1.3 3.5-1.3 5.8 0 2 1.8 3.4 4.4 4Z" />
      </svg>
    );
  }

  if (type === "торговый узел") {
    return (
      <svg {...commonProps}>
        <path d="M12 4v16" />
        <path d="M7 8h10" />
        <path d="m8 8-3 7h6L8 8Z" />
        <path d="m16 8-3 7h6l-3-7Z" />
        <path d="M8 20h8" />
      </svg>
    );
  }

  if (type === "договор") {
    return (
      <svg {...commonProps}>
        <path d="M7 4h8l3 3v13H7V4Z" />
        <path d="M15 4v4h4" />
        <path d="M10 11h5" />
        <path d="M10 15h5" />
      </svg>
    );
  }

  if (type === "реформа") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v3" />
        <path d="M12 18v3" />
        <path d="m4.2 7.5 2.6 1.5" />
        <path d="m17.2 15 2.6 1.5" />
        <path d="m19.8 7.5-2.6 1.5" />
        <path d="m6.8 15-2.6 1.5" />
      </svg>
    );
  }

  if (type === "поход") {
    return (
      <svg {...commonProps}>
        <path d="M5 20V5" />
        <path d="M5 6h10l-2 4 2 4H5" />
        <path d="M9 20h8" />
      </svg>
    );
  }

  if (type === "политическое событие") {
    return (
      <svg {...commonProps}>
        <path d="m12 4 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L12 4Z" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <path d="M5 20h14" />
      <path d="M7 20V9l5-4 5 4v11" />
      <path d="M10 20v-5h4v5" />
      <path d="M9 11h1" />
      <path d="M14 11h1" />
    </svg>
  );
}

function getTimelineBounds(routes: HistoricalRoute[]) {
  const years = routes.flatMap((route) => route.events.map((event) => event.year));

  if (years.length === 0) {
    return { minYear: 0, maxYear: 0 };
  }

  return {
    minYear: Math.min(...years),
    maxYear: Math.max(...years),
  };
}

function getVisibleRoutes(routes: HistoricalRoute[], timelineYear: number) {
  return routes
    .map((route) => ({
      route,
      events: route.events.filter((event) => event.year <= timelineYear),
    }))
    .filter(({ events }) => events.length > 0);
}

function getFlatVisibleEvents(visibleRoutes: ReturnType<typeof getVisibleRoutes>) {
  return visibleRoutes
    .flatMap(({ route, events }) => events.map((event) => ({ route, event })))
    .sort((a, b) => a.event.year - b.event.year || a.event.order - b.event.order);
}

function findFocusedRouteEvent(
  visibleRoutes: ReturnType<typeof getVisibleRoutes>,
  focus: FocusState,
) {
  const routeBundle = visibleRoutes.find(({ route }) => route.id === focus.routeId);
  const event =
    routeBundle?.events.find((item) => item.id === focus.eventId) ??
    routeBundle?.events.at(-1);

  if (routeBundle && event) {
    return { route: routeBundle.route, event };
  }

  return undefined;
}

function getLatestVisibleEventForRoute(
  route: HistoricalRoute,
  timelineYear: number,
) {
  return route.events.filter((event) => event.year <= timelineYear).at(-1);
}

function getRouteSearchText(route: HistoricalRoute) {
  return `${route.title} ${route.subtitle} ${route.purpose}`.toLowerCase();
}

function ConspectPanel({
  route,
  event,
  currentIndex,
  eventCount,
  isCollapsed,
  onCollapse,
  onExpand,
  onNext,
  onPrevious,
}: {
  route: HistoricalRoute | undefined;
  event: RouteEvent | undefined;
  currentIndex: number;
  eventCount: number;
  isCollapsed: boolean;
  onCollapse: () => void;
  onExpand: () => void;
  onNext: () => void;
  onPrevious: () => void;
}) {
  if (isCollapsed) {
    return (
      <aside className="rounded-[1.35rem] border border-slate-200 bg-white p-3 shadow-[0_14px_34px_rgba(15,23,42,0.08)]">
        <button
          className="flex h-full min-h-[92px] w-full flex-col items-start justify-between rounded-2xl bg-sky-50/80 p-4 text-left text-sky-700 ring-1 ring-sky-100 transition hover:bg-sky-100"
          onClick={onExpand}
          type="button"
        >
          <span className="text-xs font-black uppercase tracking-[0.18em]">
            Конспект
          </span>
          <span className="text-sm font-black">Показать окно</span>
        </button>
      </aside>
    );
  }

  if (!route || !event) {
    return (
      <aside className="rounded-[1.35rem] border border-slate-200 bg-white p-5 shadow-[0_14px_34px_rgba(15,23,42,0.08)]">
        <div className="flex items-start justify-between gap-4">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-sky-500">
            Конспект события
          </p>
          <button
            aria-label="Свернуть конспект"
            className="grid size-8 place-items-center rounded-xl text-xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            onClick={onCollapse}
            type="button"
          >
            ×
          </button>
        </div>
        <h2 className="mt-4 text-2xl font-black leading-tight text-slate-950">
          Выберите точку на карте
        </h2>
        <p className="mt-3 text-sm font-semibold leading-6 text-slate-500">
          Нажмите на маркер маршрута, чтобы открыть событие, контекст и
          последствия в отдельном окне справа.
        </p>
      </aside>
    );
  }

  const canGoPrevious = currentIndex > 0;
  const canGoNext = currentIndex >= 0 && currentIndex < eventCount - 1;

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white shadow-[0_14px_34px_rgba(15,23,42,0.08)]">
      <div className="flex shrink-0 items-start justify-between gap-4 p-5 pb-3">
        <EventTypeBadge type={event.type} />
        <button
          aria-label="Свернуть конспект"
          className="grid size-8 place-items-center rounded-xl text-xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          onClick={onCollapse}
          type="button"
        >
          ×
        </button>
      </div>
      <div className="atlas-sidebar-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-4 pr-4">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">
          {route.title}
        </p>
        <h2 className="mt-2 text-xl font-black leading-tight text-slate-950">
          {event.place}
        </h2>
        <p className="mt-1 text-sm font-black text-slate-600">
          {event.period} · {event.title}
        </p>
        <p className="mt-3 text-sm font-semibold leading-6 text-slate-600">
          {event.summary}
        </p>
        <div className="mt-4 space-y-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400">
              Контекст
            </p>
            <p className="mt-1 text-sm font-semibold leading-6 text-slate-600">
              {event.context}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400">
              Итог
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {event.consequence}
            </p>
          </div>
        </div>
      </div>
      <div className="shrink-0 border-t border-slate-100 bg-white/95 p-5 pt-4">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-black text-slate-600 transition hover:border-sky-200 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-35"
            disabled={!canGoPrevious}
            onClick={onPrevious}
            type="button"
          >
            Назад
          </button>
          <span className="min-w-12 text-center text-xs font-black text-slate-400">
            {currentIndex + 1} / {eventCount}
          </span>
          <button
            className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-black text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-35"
            disabled={!canGoNext}
            onClick={onNext}
            type="button"
          >
            Далее
          </button>
        </div>
      </div>
    </aside>
  );
}

function MapLegend({
  routes,
  isCollapsed,
  onCollapse,
  onExpand,
}: {
  routes: ReturnType<typeof getVisibleRoutes>;
  isCollapsed: boolean;
  onCollapse: () => void;
  onExpand: () => void;
}) {
  const legendRoutes = routes.slice(0, 5);
  const visibleTypes = Array.from(
    new Set(routes.flatMap(({ events }) => events.map((event) => event.type))),
  );

  if (isCollapsed) {
    return (
      <button
        className="absolute bottom-5 right-5 z-[520] hidden items-center gap-2 rounded-2xl bg-white/95 px-4 py-3 text-sm font-black text-slate-700 shadow-[0_16px_45px_rgba(15,23,42,0.18)] ring-1 ring-slate-200 backdrop-blur transition hover:bg-sky-50 hover:text-sky-700 xl:flex"
        onClick={onExpand}
        type="button"
      >
        <UiIcon name="map" />
        Легенда
      </button>
    );
  }

  return (
    <div className="absolute bottom-5 right-5 z-[520] hidden w-[290px] rounded-2xl bg-white/95 p-4 shadow-[0_16px_45px_rgba(15,23,42,0.18)] ring-1 ring-slate-200 backdrop-blur xl:block">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">
          Легенда
        </p>
        <button
          aria-label="Скрыть легенду"
          className="-mr-1 -mt-1 grid size-8 place-items-center rounded-xl text-xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          onClick={onCollapse}
          type="button"
        >
          ×
        </button>
      </div>
      <div className="mt-3 space-y-2.5">
        {legendRoutes.map(({ route }) => (
          <div className="flex items-center gap-3 text-sm font-bold" key={route.id}>
            <span
              className="h-1 w-8 rounded-full"
              style={{ backgroundColor: getRouteColor(route) }}
            />
            <span className="truncate text-slate-700">{route.title}</span>
          </div>
        ))}
        {routes.length > legendRoutes.length ? (
          <p className="text-xs font-black text-slate-400">
            +{routes.length - legendRoutes.length} маршрутов на карте
          </p>
        ) : null}
      </div>
      <div className="mt-4 border-t border-slate-200 pt-3">
        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
          Типы точек
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {visibleTypes.map((type) => (
            <div
              className="flex min-w-0 items-center gap-2 text-xs font-bold text-slate-600"
              key={type}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 ring-1 ring-slate-200">
                <EventIcon type={type} />
              </span>
              <span className="truncate">{typeLabels[type]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TimelinePanel({
  minYear,
  maxYear,
  value,
  visibleEventCount,
  totalEventCount,
  focusedEvent,
  timelineEvents,
  timelineTitle,
  timelineAccentColor,
  onChange,
  onSelectEvent,
}: {
  minYear: number;
  maxYear: number;
  value: number;
  visibleEventCount: number;
  totalEventCount: number;
  focusedEvent: RouteEvent | undefined;
  timelineEvents: TimelineEventItem[];
  timelineTitle: string;
  timelineAccentColor: string;
  onChange: (year: number) => void;
  onSelectEvent: (routeId: string, eventId: string) => void;
}) {
  return (
    <section className="shrink-0 overflow-hidden rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid size-12 place-items-center rounded-2xl bg-sky-50 text-sky-500 ring-1 ring-sky-100">
            <UiIcon name="clock" />
          </span>
          <div>
            <p className="text-sm font-black text-slate-400">
              Таймлайн маршрута
            </p>
            <h2 className="text-2xl font-black tracking-tight text-slate-950">
              {timelineTitle}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-black text-slate-600">
            до {value} г.
          </span>
          <span className="rounded-full bg-sky-50 px-3 py-1.5 text-sm font-black text-sky-600">
            {visibleEventCount}/{totalEventCount} событий
          </span>
        </div>
      </div>

      <div className="mt-6">
        <input
          aria-label="Год на таймлайне"
          className="timeline-range w-full"
          disabled={minYear === maxYear}
          max={maxYear}
          min={minYear}
          onChange={(event) => onChange(Number(event.target.value))}
          onInput={(event) => onChange(Number(event.currentTarget.value))}
          style={{ accentColor: timelineAccentColor }}
          type="range"
          value={value}
        />
        <div className="mt-2 flex justify-between text-xs font-black text-slate-400">
          <span>{minYear}</span>
          <span>показываем события, которые уже произошли</span>
          <span>{maxYear}</span>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {timelineEvents.length > 0 ? (
          timelineEvents.slice(-5).map(({ route, event }) => {
            const isActive = focusedEvent?.id === event.id;
            const routeColor = getRouteColor(route);

            return (
              <button
                className={`min-h-[126px] rounded-2xl border p-4 text-left transition ${
                  isActive
                    ? "border-sky-300 bg-sky-50 shadow-[0_14px_30px_rgba(14,165,233,0.14)]"
                    : "border-slate-200 bg-white hover:border-sky-200 hover:bg-sky-50/50"
                }`}
                key={event.id}
                onClick={() => onSelectEvent(route.id, event.id)}
                type="button"
              >
                <div className="flex gap-3">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                      isActive
                        ? "text-white shadow-[0_10px_24px_rgba(15,23,42,0.16)]"
                        : "bg-sky-50 text-sky-500"
                    }`}
                    style={isActive ? { backgroundColor: routeColor } : undefined}
                  >
                    <EventIcon type={event.type} />
                  </span>
                  <span>
                    <span className="block text-sm font-black text-slate-950">
                      {event.place}
                    </span>
                    <span className="mt-1 block text-xs font-bold text-slate-400">
                      {event.period} · {route.title}
                    </span>
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm font-semibold leading-5 text-slate-600">
                  {event.summary}
                </p>
              </button>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm font-bold text-slate-400 xl:col-span-5">
            Для выбранного года на этом маршруте пока нет видимых событий.
          </div>
        )}
      </div>
    </section>
  );
}

export function HistoricalRouteApp() {
  const [activeCategories, setActiveCategories] =
    useState<RouteCategory[]>(routeCategories);
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [timelineYear, setTimelineYear] = useState(1775);
  const [searchQuery, setSearchQuery] = useState("");
  const [focus, setFocus] = useState<FocusState>({
    routeId: undefined,
    eventId: undefined,
  });
  const [isConspectCollapsed, setIsConspectCollapsed] = useState(false);
  const [isLegendCollapsed, setIsLegendCollapsed] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isRoutePickerOpen, setIsRoutePickerOpen] = useState(false);
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [, startTransition] = useTransition();
  const normalizedSearch = deferredSearchQuery.trim().toLowerCase();

  const filteredRoutes = historicalRoutes.filter((route) => {
    const categoryMatches = activeCategories.includes(route.category);
    const periodMatches = periodFilter === "all" || route.period === periodFilter;
    const searchMatches =
      normalizedSearch.length === 0 ||
      getRouteSearchText(route).includes(normalizedSearch);

    return categoryMatches && periodMatches && searchMatches;
  });
  const { minYear, maxYear } = getTimelineBounds(filteredRoutes);
  const safeTimelineYear =
    minYear === maxYear
      ? maxYear
      : Math.min(Math.max(timelineYear, minYear), maxYear);
  const visibleRoutes = getVisibleRoutes(filteredRoutes, safeTimelineYear);
  const visibleEvents = getFlatVisibleEvents(visibleRoutes);
  const focused = findFocusedRouteEvent(visibleRoutes, focus);
  const selectedRouteVisibleEvents =
    visibleRoutes.find(({ route }) => route.id === focused?.route.id)?.events ?? [];
  const selectedEventIndex = selectedRouteVisibleEvents.findIndex(
    (event) => event.id === focused?.event.id,
  );
  const timelineEvents: TimelineEventItem[] = focused
    ? selectedRouteVisibleEvents.map((event) => ({ route: focused.route, event }))
    : visibleEvents;
  const totalFilteredEventCount = filteredRoutes.reduce(
    (total, route) => total + route.events.length,
    0,
  );
  const timelineTitle = focused
    ? `${focused.route.title} (${focused.route.startYear}–${focused.route.endYear})`
    : filteredRoutes.length === 1
      ? `${filteredRoutes[0].title} (${filteredRoutes[0].startYear}–${filteredRoutes[0].endYear})`
      : "Все маршруты до выбранного года";
  const timelineAccentRoute =
    focused?.route ?? (filteredRoutes.length === 1 ? filteredRoutes[0] : undefined);
  const timelineAccentColor = timelineAccentRoute
    ? getRouteColor(timelineAccentRoute)
    : "#2f8fa3";
  const selectedRouteOption = filteredRoutes.find(
    (route) => route.id === focused?.route.id,
  );
  const getCategoryRouteCount = (category: RouteCategory) =>
    historicalRoutes.filter((route) => {
      const periodMatches = periodFilter === "all" || route.period === periodFilter;
      const searchMatches =
        normalizedSearch.length === 0 ||
        getRouteSearchText(route).includes(normalizedSearch);

      return route.category === category && periodMatches && searchMatches;
    }).length;

  const selectEvent = (routeId: string, eventId: string) => {
    startTransition(() => {
      setFocus({ routeId, eventId });
      setIsConspectCollapsed(false);
      setIsRoutePickerOpen(false);
    });
  };

  const clearFocus = () => {
    startTransition(() => {
      setFocus({ routeId: undefined, eventId: undefined });
      setIsConspectCollapsed(false);
      setIsRoutePickerOpen(false);
    });
  };

  const selectRoute = (route: HistoricalRoute) => {
    const latestPassedEvent = getLatestVisibleEventForRoute(route, timelineYear);
    const targetEvent = latestPassedEvent ?? route.events[0];

    startTransition(() => {
      if (!latestPassedEvent) {
        setTimelineYear(targetEvent.year);
      }

      setFocus({ routeId: route.id, eventId: targetEvent.id });
      setIsConspectCollapsed(false);
      setIsRoutePickerOpen(false);
    });
  };

  const selectFocusedRouteEventByOffset = (offset: number) => {
    if (!focused || selectedEventIndex < 0) {
      return;
    }

    const nextEvent = selectedRouteVisibleEvents[selectedEventIndex + offset];

    if (nextEvent) {
      selectEvent(focused.route.id, nextEvent.id);
    }
  };

  const toggleCategory = (category: RouteCategory) => {
    startTransition(() => {
      setActiveCategories((currentCategories) =>
        currentCategories.includes(category)
          ? currentCategories.filter((item) => item !== category)
          : [...currentCategories, category],
      );
      setIsRoutePickerOpen(false);
    });
  };

  const updatePeriodFilter = (nextFilter: PeriodFilter) => {
    startTransition(() => {
      setPeriodFilter(nextFilter);
      setIsRoutePickerOpen(false);
    });
  };

  const collapseSidebar = () => {
    startTransition(() => {
      setIsSidebarCollapsed(true);
      setIsRoutePickerOpen(false);
    });
  };

  const expandSidebar = () => {
    startTransition(() => {
      setIsSidebarCollapsed(false);
    });
  };

  const activeCategoryKey =
    routeCategories.filter((category) => activeCategories.includes(category)).join("|") ||
    "none";
  const filterKey = `${activeCategoryKey}:${periodFilter}:${normalizedSearch}`;

  return (
    <main className="relative min-h-screen bg-[#eef3f8] text-slate-950 lg:flex lg:h-screen lg:overflow-hidden">
      <aside
        className={`relative z-20 flex flex-col overflow-hidden rounded-r-[2rem] bg-black text-white shadow-[18px_0_60px_rgba(15,23,42,0.18)] transition-[width,padding] duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
          isSidebarCollapsed
            ? "w-[76px] min-w-[76px] p-3 lg:w-[76px] lg:min-w-[76px]"
            : "w-full p-5 opacity-100 lg:w-[360px]"
        }`}
      >
        <div className="absolute inset-0 rounded-r-[2rem] bg-[radial-gradient(circle_at_20%_0%,rgba(14,165,233,0.24),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.04),transparent_45%)]" />
        <div className="relative flex h-full min-h-0 min-w-0 flex-col">
          {isSidebarCollapsed ? (
            <div className="flex h-full min-h-0 flex-col items-center justify-between py-1">
              <button
                aria-label="Показать боковую панель"
                className="grid size-10 shrink-0 place-items-center self-center rounded-[1.1rem] border border-white/10 bg-white/[0.08] text-white/80 transition hover:bg-white/[0.14] hover:text-white"
                onClick={expandSidebar}
                type="button"
              >
                <SidebarToggleIcon collapsed={true} />
              </button>

              <div className="flex flex-1 items-center justify-center">
                <span className="rotate-180 [writing-mode:vertical-rl] text-[11px] font-black uppercase tracking-[0.34em] text-white/55">
                  Маршруты
                </span>
              </div>

              <div className="scale-[0.58] opacity-75">
                <CompassLogo />
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <div className="shrink-0 pt-1">
                    <CompassLogo />
                  </div>
                  <h1 className="min-w-0 text-3xl font-black leading-[0.95] tracking-[-0.04em]">
                    Исторические маршруты
                  </h1>
                </div>
                <button
                  aria-label="Скрыть боковую панель"
                  className="mt-2 grid size-10 shrink-0 place-items-center rounded-[1.1rem] border border-white/10 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12] hover:text-white"
                  onClick={collapseSidebar}
                  type="button"
                >
                  <SidebarToggleIcon collapsed={false} />
                </button>
              </div>

              <div className="my-5 h-px shrink-0 bg-white/12" />

              <div className="atlas-sidebar-scroll min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.035)]">
                  <div className="mb-4">
                    <p className="text-xs font-black uppercase tracking-[0.22em] text-zinc-500">
                      Категории маршрутов
                    </p>
                    <h2 className="mt-1 text-lg font-black tracking-[-0.02em]">
                      Маршруты
                    </h2>
                    <p className="mt-2 text-sm font-semibold leading-5 text-zinc-400">
                      Отметьте типы маршрутов, которые должны остаться на карте.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {routeCategories.map((category) => {
                      const routeCount = getCategoryRouteCount(category);
                      const isSelected = activeCategories.includes(category);

                      return (
                        <label
                          className={`flex cursor-pointer items-center gap-4 rounded-[1.45rem] border px-4 py-4 transition ${
                            isSelected
                              ? "border-sky-400/70 bg-sky-400/10 shadow-[0_14px_34px_rgba(14,165,233,0.12)]"
                              : "border-white/10 bg-black/20 hover:bg-white/[0.06]"
                          }`}
                          key={category}
                        >
                          <input
                            checked={isSelected}
                            className="size-4 shrink-0 accent-sky-400"
                            onChange={() => toggleCategory(category)}
                            type="checkbox"
                          />
                          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/10">
                            <CategoryIcon category={category} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-black text-white">
                              {categoryLabels[category]}
                            </span>
                            <span className="mt-1 block text-xs font-bold text-zinc-400">
                              {routeCount} маршрутов под текущие фильтры
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex min-h-[56px] items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                    <span className="text-xs font-black uppercase tracking-[0.18em] text-zinc-500">
                      Активно
                    </span>
                    <span className="text-sm font-black text-white">
                      {activeCategories.length}/{routeCategories.length}
                    </span>
                  </div>
                </section>

                <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-zinc-500">
                    Фильтр
                  </p>
                  <label className="mt-1 block">
                    <span className="text-lg font-black tracking-[-0.02em]">
                      Поиск по названию
                    </span>
                    <input
                      className="mt-3 w-full rounded-2xl border border-white/12 bg-black/40 px-4 py-2.5 text-sm font-bold text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-400"
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Введите название..."
                      type="search"
                      value={searchQuery}
                    />
                  </label>
                </section>

                <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-3">
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-zinc-500">
                    Список
                  </p>
                  <h2 className="mt-1 text-lg font-black tracking-[-0.02em]">
                    Выбор маршрута
                  </h2>

                  <label className="relative mt-3 block">
                    <span className="text-sm font-bold text-zinc-400">Период</span>
                    <select
                      className="atlas-select mt-2 w-full appearance-none rounded-2xl border border-white/12 bg-black/40 px-4 py-2.5 pr-10 text-sm font-bold text-white outline-none transition focus:border-sky-400"
                      onChange={(event) =>
                        updatePeriodFilter(event.target.value as PeriodFilter)
                      }
                      value={periodFilter}
                    >
                      <option value="all">Все периоды</option>
                      {routePeriods.map((period) => (
                        <option key={period} value={period}>
                          {period}
                        </option>
                      ))}
                    </select>
                    <span className="pointer-events-none absolute right-4 top-[39px] grid size-5 place-items-center text-zinc-300">
                      <ChevronIcon className="size-4" />
                    </span>
                  </label>

                  <div className="relative mt-3">
                    <span className="mb-2 block text-sm font-bold text-zinc-400">
                      Маршрут
                    </span>
                    <button
                      className="flex w-full items-center gap-3 rounded-2xl border border-sky-500/60 bg-sky-500/10 px-4 py-3 text-left text-sm font-black text-white outline-none transition hover:border-sky-300"
                      onClick={() => setIsRoutePickerOpen((isOpen) => !isOpen)}
                      type="button"
                    >
                      <span
                        className="size-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor: selectedRouteOption
                            ? getRouteColor(selectedRouteOption)
                            : "#7bb6c9",
                        }}
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {selectedRouteOption
                          ? `${selectedRouteOption.title} · ${selectedRouteOption.startYear}–${selectedRouteOption.endYear} гг.`
                          : filteredRoutes.length === 0
                            ? "Нет маршрутов"
                            : "Все маршруты без фокуса"}
                      </span>
                      <span className="grid size-5 shrink-0 place-items-center text-white">
                        <ChevronIcon
                          className={`size-4 transition ${
                            isRoutePickerOpen ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>

                    {isRoutePickerOpen ? (
                      <div className="mt-2 overflow-hidden rounded-2xl border border-white/10 bg-black/35 ring-1 ring-white/5">
                        <div className="atlas-sidebar-scroll max-h-[240px] overflow-y-auto p-2">
                          <button
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition ${
                              !selectedRouteOption
                                ? "bg-white text-slate-950"
                                : "text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                            }`}
                            onClick={clearFocus}
                            type="button"
                          >
                            <span className="size-3 shrink-0 rounded-full bg-slate-500" />
                            <span className="min-w-0 flex-1 truncate">
                              Все маршруты без фокуса
                            </span>
                          </button>

                          {filteredRoutes.map((route) => {
                            const isRouteActive = selectedRouteOption?.id === route.id;

                            return (
                              <button
                                className={`mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition ${
                                  isRouteActive
                                    ? "bg-white text-slate-950"
                                    : "text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                                }`}
                                key={route.id}
                                onClick={() => selectRoute(route)}
                                type="button"
                              >
                                <span
                                  className="size-3 shrink-0 rounded-full"
                                  style={{ backgroundColor: getRouteColor(route) }}
                                />
                                <span className="min-w-0 flex-1 truncate">
                                  {route.title}
                                </span>
                                <span className="shrink-0 text-[10px] font-black text-zinc-500">
                                  {route.startYear}–{route.endYear}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {focused?.route ? (
                    <p className="mt-3 rounded-2xl bg-white/[0.05] px-3 py-2 text-xs font-bold text-zinc-500 ring-1 ring-white/10">
                      {selectedRouteVisibleEvents.length}/{focused.route.events.length} точек
                      видно в выбранном маршруте
                    </p>
                  ) : null}
                </section>
              </div>

              <footer className="mt-4 shrink-0 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <p className="text-sm font-black text-white">
                  Учитесь. Исследуйте. Понимайте.
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-sky-300">
                  История в ваших руках
                </p>
              </footer>
            </>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:h-screen lg:overflow-hidden lg:p-5">
        <section className="flex min-h-0 flex-1 flex-col rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.08)]">
          <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-2xl bg-sky-50 text-sky-500 ring-1 ring-sky-100">
                <UiIcon name="map" />
              </span>
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-sky-500">
                  Карта с маршрутами
                </p>
                <h2 className="text-3xl font-black tracking-[-0.03em] text-slate-950">
                  Все события на одной карте
                </h2>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center sm:w-[360px]">
              <div className="rounded-2xl bg-slate-50 px-3 py-2">
                <p className="text-xs font-black text-slate-400">Маршрутов</p>
                <p className="text-xl font-black text-slate-950">
                  {historicalRoutes.length}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-2">
                <p className="text-xs font-black text-slate-400">В фильтре</p>
                <p className="text-xl font-black text-slate-950">
                  {filteredRoutes.length}
                </p>
              </div>
              <div className="rounded-2xl bg-sky-50 px-3 py-2">
                <p className="text-xs font-black text-sky-500">Видно</p>
                <p className="text-xl font-black text-sky-600">
                  {visibleEvents.length}
                </p>
              </div>
            </div>
          </div>

          <div
            className={`grid min-h-[420px] flex-1 gap-4 ${
              isConspectCollapsed
                ? "xl:grid-cols-[minmax(0,1fr)_190px]"
                : "xl:grid-cols-[minmax(0,1fr)_360px]"
            }`}
          >
            <div className="relative min-h-[420px] overflow-hidden rounded-[1.35rem] border border-cyan-100 bg-[#e8f6fb]">
              <RouteMap
                boundsKey={filterKey}
                onSelectEvent={selectEvent}
                routes={visibleRoutes}
                selectedEventId={focused?.event.id}
                selectedRouteId={focused?.route.id}
              />
              <div className="absolute left-5 top-5 z-[510] flex max-w-[min(560px,calc(100%-40px))] items-center gap-2 rounded-full bg-white/92 px-4 py-2 text-sm font-black text-slate-700 shadow-[0_12px_34px_rgba(15,23,42,0.14)] ring-1 ring-cyan-100 backdrop-blur">
                <span className="truncate">
                  {focused
                    ? `${focused.event.place} · ${focused.route.title}`
                    : "Все маршруты на карте"}
                </span>
                {focused ? (
                  <button
                    className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-black text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                    onClick={clearFocus}
                    type="button"
                  >
                    Снять фокус
                  </button>
                ) : null}
              </div>
              <MapLegend
                isCollapsed={isLegendCollapsed}
                onCollapse={() => setIsLegendCollapsed(true)}
                onExpand={() => setIsLegendCollapsed(false)}
                routes={visibleRoutes}
              />
            </div>
            <ConspectPanel
              currentIndex={selectedEventIndex}
              event={focused?.event}
              eventCount={selectedRouteVisibleEvents.length}
              isCollapsed={isConspectCollapsed}
              onCollapse={() => setIsConspectCollapsed(true)}
              onExpand={() => setIsConspectCollapsed(false)}
              onNext={() => selectFocusedRouteEventByOffset(1)}
              onPrevious={() => selectFocusedRouteEventByOffset(-1)}
              route={focused?.route}
            />
          </div>
        </section>

        <TimelinePanel
          focusedEvent={focused?.event}
          maxYear={maxYear}
          minYear={minYear}
          onChange={setTimelineYear}
          onSelectEvent={selectEvent}
          timelineAccentColor={timelineAccentColor}
          timelineEvents={timelineEvents}
          timelineTitle={timelineTitle}
          totalEventCount={totalFilteredEventCount}
          value={safeTimelineYear}
          visibleEventCount={visibleEvents.length}
        />
      </div>
    </main>
  );
}
