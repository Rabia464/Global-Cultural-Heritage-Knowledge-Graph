export const CATEGORY_LABELS: Record<string, string> = {
  cuisine: 'Cuisine',
  clothing_and_accessories: 'Clothing & Accessories',
  holidays_and_festivals: 'Holidays & Festivals',
  landmarks: 'Landmarks',
  historical_events: 'Historical Events',
  sports_people: 'Sports People',
  sports_teams: 'Sports Teams',
};

export const CATEGORY_COLORS: Record<string, string> = {
  cuisine: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  clothing_and_accessories: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  holidays_and_festivals: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  landmarks: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  historical_events: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports_people: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  sports_teams: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
};

export const CATEGORY_HEX: Record<string, string> = {
  cuisine: '#f59e0b',
  clothing_and_accessories: '#f43f5e',
  holidays_and_festivals: '#8b5cf6',
  landmarks: '#10b981',
  historical_events: '#0ea5e9',
  sports_people: '#f97316',
  sports_teams: '#06b6d4',
};

export const CONTINENT_LABELS: Record<string, string> = {
  asia: 'Asia',
  europe: 'Europe',
  africa: 'Africa',
  north_america: 'North America',
  south_america: 'South America',
  oceania: 'Oceania',
};

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function formatCategory(cat: string): string {
  return CATEGORY_LABELS[cat] ?? cat.replace(/_/g, ' ');
}

export function formatContinent(cont: string): string {
  return CONTINENT_LABELS[cont] ?? cont.replace(/_/g, ' ');
}
