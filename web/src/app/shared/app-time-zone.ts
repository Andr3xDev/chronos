/** V1 fixes the zone for every user; it is not a setting. */
export const APP_TIME_ZONE = 'America/Bogota';
/** Colombia has no DST, so a fixed offset is exact; a spec compares it with `Intl` to catch drift. */
export const APP_UTC_OFFSET_MINUTES = -300;
