import { PrayerTimes, City } from '../types';

// Al-Adhan API method for Algeria: Ministry of Religious Affairs and Wakfs
const PRAYER_API_METHOD = 10;

export const fetchPrayerTimesForCity = async (city: City): Promise<PrayerTimes> => {
  const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city.name_en)}&country=DZ&method=${PRAYER_API_METHOD}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API call failed with status: ${response.status}`);
    }
    const data = await response.json();
    
    if (data.code !== 200 || !data.data.timings) {
        throw new Error(`API returned an error or invalid data: ${data.status}`);
    }

    const timings = data.data.timings;

    // Map API response to our PrayerTimes interface
    const prayerTimes: PrayerTimes = {
      fajr: timings.Fajr.substring(0, 5),
      sunrise: timings.Sunrise.substring(0, 5),
      dhuhr: timings.Dhuhr.substring(0, 5),
      asr: timings.Asr.substring(0, 5),
      maghrib: timings.Maghrib.substring(0, 5),
      isha: timings.Isha.substring(0, 5),
    };
    
    return prayerTimes;

  } catch (error) {
    console.error("Failed to fetch prayer times from API, using mock data as fallback:", error);
    
    // Fallback to mock data if API fails
    const addMinutes = (time: string, minutes: number): string => {
        const [hours, mins] = time.split(':').map(Number);
        const date = new Date();
        date.setHours(hours, mins + minutes, 0, 0);
        const newHours = date.getHours().toString().padStart(2, '0');
        const newMins = date.getMinutes().toString().padStart(2, '0');
        return `${newHours}:${newMins}`;
    };
    
    // Simplified mock logic for fallback
    const baseTimes = { fajr: '04:15', sunrise: '06:00', dhuhr: '12:50', asr: '16:40', maghrib: '19:55', isha: '21:30' };
    const seed = city.id % 10;
    
    return {
        fajr: addMinutes(baseTimes.fajr, seed * 2),
        sunrise: addMinutes(baseTimes.sunrise, seed * 2),
        dhuhr: addMinutes(baseTimes.dhuhr, seed),
        asr: addMinutes(baseTimes.asr, seed * -1),
        maghrib: addMinutes(baseTimes.maghrib, seed * -2),
        isha: addMinutes(baseTimes.isha, seed * -2),
    };
  }
};