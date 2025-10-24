export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface Prayer {
  name: PrayerName;
  time: string;
}

export interface PrayerTimes {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface City {
  id: number;
  name: string; // Arabic name
  name_en: string; // English name for API
  lat: number;
  lon: number;
}

export interface PrayerSetting {
  enabled: boolean;
  duration: number; // in minutes
}

export type PrayerSettings = Record<PrayerName, PrayerSetting>;