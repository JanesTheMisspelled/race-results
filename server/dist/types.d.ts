export type ResultType = "time" | "distance" | "laps" | "points" | "kg";
export interface RaceType {
    id: number;
    name: string;
    discipline_fields: string[];
    result_type: ResultType;
    background_color?: string | null;
    foreground_color?: string | null;
}
export interface Race {
    id: number;
    name: string;
    race_type_id: number;
    location: string;
    race_type_name?: string;
    discipline_fields?: string[];
    result_type?: ResultType;
    race_type_background_color?: string | null;
    race_type_foreground_color?: string | null;
}
export interface RaceResult {
    id: number;
    race_id: number;
    year: number;
    total_time: number;
    distance: number;
    laps: number;
    points: number;
    weight: number;
    discipline_data: Record<string, number>;
    additional_info: Record<string, string>;
    notes: string;
    organizer_changed: boolean;
    created_at: string;
    updated_at: string;
    race_name?: string;
    location?: string;
    race_type_id?: number;
    race_type_name?: string;
    discipline_fields?: string[];
    result_type?: ResultType;
    race_type_background_color?: string | null;
    race_type_foreground_color?: string | null;
    is_shadow?: boolean;
    shadow_discipline?: string;
    shadow_parent_result_id?: number;
    shadow_source_race_type_id?: number;
    shadow_source_race_type_name?: string;
}
export interface CreateRaceType {
    name: string;
    discipline_fields: string[];
    result_type?: ResultType;
    background_color?: string | null;
    foreground_color?: string | null;
}
export interface UpdateRaceType {
    name?: string;
    discipline_fields?: string[];
    result_type?: ResultType;
    background_color?: string | null;
    foreground_color?: string | null;
}
export interface CreateRace {
    name: string;
    race_type_id: number;
    location: string;
}
export interface UpdateRace {
    name?: string;
    race_type_id?: number;
    location?: string;
}
export interface CreateRaceResult {
    race_id: number;
    year: number;
    total_time?: number;
    distance?: number;
    laps?: number;
    points?: number;
    weight?: number;
    discipline_data?: Record<string, number>;
    additional_info?: Record<string, string>;
    notes?: string;
    organizer_changed?: boolean;
}
export interface UpdateRaceResult {
    race_id?: number;
    year?: number;
    total_time?: number;
    distance?: number;
    laps?: number;
    points?: number;
    weight?: number;
    discipline_data?: Record<string, number>;
    additional_info?: Record<string, string>;
    notes?: string;
    organizer_changed?: boolean;
}
export declare const ALLOWED_IMAGE_TYPES: readonly ["image/jpeg", "image/png", "image/webp", "image/gif"];
export type ImageMimeType = (typeof ALLOWED_IMAGE_TYPES)[number];
export interface RaceImage {
    id: number;
    result_id: number;
    filename: string;
    mime_type: string;
    caption: string | null;
    sort_order: number;
    created_at: string;
    thumbnail?: string;
}
export interface CreateRaceImage {
    filename: string;
    mime_type: string;
    data: string;
    caption?: string;
}
export interface UpdateRaceImage {
    caption?: string;
    sort_order?: number;
}
export interface RaceTypeShadow {
    id: number;
    source_race_type_id: number;
    discipline_field: string;
    target_race_type_id: number;
    created_at: string;
    target_race_type_name?: string;
    target_result_type?: ResultType;
}
export interface CreateRaceTypeShadow {
    discipline_field: string;
    target_race_type_id: number;
}
//# sourceMappingURL=types.d.ts.map