import type { HistoricalRoute } from "@/data/routes";

function createRouteColorMap() {
  const campaigns = [
    "peter-baltic-route",
    "azov-campaigns",
    "great-embassy",
    "saint-petersburg-foundation",
    "persian-campaign",
    "first-militia",
    "second-militia",
    "false-dmitry-campaign",
    "polish-intervention",
    "lithuanian-campaign",
    "mongol-invasion-batu",
    "princes-to-horde",
    "alexander-nevsky-campaigns",
    "livonian-war",
    "patriotic-war-1812",
    "foreign-campaigns-1813-1814",
    "sealed-train-1917",
    "operation-barbarossa",
    "battle-of-moscow",
    "battle-of-stalingrad",
    "battle-of-kursk",
    "operation-bagration",
    "berlin-operation",
  ] as const;

  const revolts = [
    "bolotnikov-movement",
    "razin-revolt",
    "pugachev-revolt",
    "kornilov-revolt",
  ] as const;

  const tradeRoutes = [
    "varangians-to-greeks",
    "silk-road",
    "lend-lease-routes",
    "industrial-evacuation",
  ] as const;

  const campaignPalette = [
    "#2f5f9f",
    "#3d73b0",
    "#4d88c2",
    "#29558d",
    "#556fcb",
    "#6785d8",
    "#3d66a8",
    "#2f6cbe",
    "#7694d6",
    "#5d7fc8",
    "#244a7c",
    "#8a9fe2",
    "#447ab6",
    "#385d96",
    "#88add8",
    "#527fc1",
    "#9caee8",
    "#3569a6",
    "#6d88d0",
    "#4b689a",
    "#79a2d4",
    "#2e527f",
    "#6c8ab7",
  ] as const;

  const revoltPalette = [
    "#c65f75",
    "#d47288",
    "#b94a62",
    "#e28a98",
  ] as const;

  const tradePalette = [
    "#1f8f74",
    "#3ba78d",
    "#167b63",
    "#63b9a1",
  ] as const;

  const routeColorEntries: Array<[string, string]> = [
    ...campaigns.map(
      (id, index) => [id, campaignPalette[index]] as [string, string],
    ),
    ...revolts.map((id, index) => [id, revoltPalette[index]] as [string, string]),
    ...tradeRoutes.map(
      (id, index) => [id, tradePalette[index]] as [string, string],
    ),
  ];

  return Object.fromEntries(routeColorEntries) as Record<string, string>;
}

const routeColorById = createRouteColorMap();

export function getRouteColor(route: HistoricalRoute) {
  return routeColorById[route.id] ?? route.color;
}
