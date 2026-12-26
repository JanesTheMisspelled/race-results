import axios from "axios";
import type { RaceType, Race, RaceResult, RaceImage, RaceTypeShadow } from "./types";

const api = axios.create({ baseURL: "/api" });

export const getRaceTypes = () => api.get<RaceType[]>("/race-types").then((r) => r.data);
export const getRaceType = (id: number) => api.get<RaceType>(`/race-types/${id}`).then((r) => r.data);
export const getRaceTypeResults = (id: number) =>
  api.get<RaceResult[]>(`/race-types/${id}/results`).then((r) => r.data);
export const createRaceType = (data: Omit<RaceType, "id">) => api.post<RaceType>("/race-types", data).then((r) => r.data);
export const updateRaceType = (id: number, data: Partial<RaceType>) => api.put<RaceType>(`/race-types/${id}`, data).then((r) => r.data);
export const deleteRaceType = (id: number) => api.delete(`/race-types/${id}`);
export const getRaceTypeShadows = (id: number) =>
  api.get<RaceTypeShadow[]>(`/race-types/${id}/shadows`).then((r) => r.data);
export const getAllRaceTypeShadows = () =>
  api.get<RaceTypeShadow[]>("/race-types/shadows").then((r) => r.data);
export const createRaceTypeShadow = (
  id: number,
  data: { discipline_field: string; target_race_type_id: number }
) => api.post<RaceTypeShadow>(`/race-types/${id}/shadows`, data).then((r) => r.data);
export const deleteRaceTypeShadow = (shadowId: number) => api.delete(`/race-types/shadows/${shadowId}`);

export const getRaces = () => api.get<Race[]>("/races").then((r) => r.data);
export const getRace = (id: number) => api.get<Race>(`/races/${id}`).then((r) => r.data);
export const createRace = (data: Omit<Race, "id" | "race_type_name" | "discipline_fields">) => api.post<Race>("/races", data).then((r) => r.data);
export const updateRace = (id: number, data: Partial<Race>) => api.put<Race>(`/races/${id}`, data).then((r) => r.data);
export const deleteRace = (id: number) => api.delete(`/races/${id}`);

export const getResults = (raceId?: number) =>
  api.get<RaceResult[]>("/results", { params: raceId ? { race_id: raceId } : undefined }).then((r) => r.data);
export const getResult = (id: number) => api.get<RaceResult>(`/results/${id}`).then((r) => r.data);
export const createResult = (data: {
  race_id: number;
  year: number;
  total_time?: number;
  distance?: number;
  laps?: number;
  points?: number;
  weight?: number;
  discipline_data: Record<string, number>;
  additional_info: Record<string, string>;
  notes?: string;
  organizer_changed?: boolean;
}) => api.post<RaceResult>("/results", data).then((r) => r.data);
export const updateResult = (id: number, data: Partial<RaceResult>) => api.put<RaceResult>(`/results/${id}`, data).then((r) => r.data);
export const deleteResult = (id: number) => api.delete(`/results/${id}`);

export const getRaceResults = (raceId: number) => api.get<RaceResult[]>(`/races/${raceId}/results`).then((r) => r.data);

export const getResultImages = (resultId: number) =>
  api.get<RaceImage[]>(`/results/${resultId}/images`).then((r) => r.data);
export const addResultImage = (
  resultId: number,
  data: { filename: string; mime_type: string; data: string; caption?: string }
) => api.post<RaceImage>(`/results/${resultId}/images`, data).then((r) => r.data);
export const updateImage = (id: number, data: { caption?: string; sort_order?: number }) =>
  api.put<RaceImage>(`/images/${id}`, data).then((r) => r.data);
export const deleteImage = (id: number) => api.delete(`/images/${id}`);
export const imageUrl = (id: number) => `/api/images/${id}`;

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function parseTime(timeStr: string): number {
  const parts = timeStr.split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parseInt(timeStr, 10) || 0;
}

export function formatResult(result: RaceResult): string {
  if (result.result_type === "distance") {
    return result.distance > 0 ? `${result.distance.toFixed(2)} km` : "-";
  }
  if (result.result_type === "laps") {
    return result.laps > 0 ? `${result.laps} ${result.laps === 1 ? "lap" : "laps"}` : "-";
  }
  if (result.result_type === "points") {
    return result.points > 0 ? `${result.points} ${result.points === 1 ? "point" : "points"}` : "-";
  }
  if (result.result_type === "kg") {
    return result.weight > 0 ? `${result.weight} kg` : "-";
  }
  return formatTime(result.total_time);
}

// Discipline splits: a field is stored as `name` (a time split, the default) or
// `name:unit` (e.g. `strength:kg`, `endurance:m`). discipline_data holds seconds for
// time splits and the plain number in that unit for everything else.
export const SPLIT_UNITS = ["time", "kg", "m", "km"];

export function parseSplitField(field: string): { name: string; unit: string } {
  const i = field.indexOf(":");
  return i === -1 ? { name: field, unit: "time" } : { name: field.slice(0, i), unit: field.slice(i + 1) };
}

export function splitLabel(field: string): string {
  const { name, unit } = parseSplitField(field);
  const title = name.charAt(0).toUpperCase() + name.slice(1);
  return unit === "time" ? title : `${title} (${unit})`;
}

export function formatSplit(field: string, value: number): string {
  const { unit } = parseSplitField(field);
  return unit === "time" ? formatTime(value) : `${value} ${unit}`;
}

// Black or white, whichever reads better on a #rrggbb background.
export function contrastText(background: string): string {
  const n = parseInt(background.slice(1), 16);
  const brightness = ((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114;
  return brightness >= 128000 ? "#000000" : "#ffffff";
}
