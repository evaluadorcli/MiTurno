const MANAGUA_OFFSET_MINUTES = -360;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function parseTimeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function formatMinutesAsTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function timeToDate(value: string): Date {
  const [hours, minutes] = value.split(':').map(Number);
  return new Date(Date.UTC(1970, 0, 1, hours, minutes));
}

export function minutesToDate(value: number): Date {
  return new Date(
    Date.UTC(1970, 0, 1, Math.floor(value / 60), value % 60),
  );
}

export function dateToMinutes(value: Date): number {
  return value.getUTCHours() * 60 + value.getUTCMinutes();
}

function shiftToManagua(instant: Date): Date {
  return new Date(instant.getTime() + MANAGUA_OFFSET_MINUTES * 60_000);
}

export function toManaguaDateKey(instant: Date): string {
  return shiftToManagua(instant).toISOString().slice(0, 10);
}

export function toManaguaMinutes(instant: Date): number {
  const shifted = shiftToManagua(instant);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

export function managuaDayOfWeek(dateKey: string): number {
  const day = new Date(`${dateKey}T00:00:00.000Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function managuaDateTime(dateKey: string, minutes: number): Date {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return new Date(`${dateKey}T${pad(hours)}:${pad(remainingMinutes)}:00.000-06:00`);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function currentManaguaDateKey(): string {
  return toManaguaDateKey(new Date());
}
