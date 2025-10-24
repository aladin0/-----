import React, { useState, useEffect, useMemo } from 'react';
import { PrayerTimes, PrayerName, PrayerSettings } from '../types';
import { PRAYER_NAMES } from '../constants';
import { FajrIcon, DhuhrIcon, AsrIcon, MaghribIcon, IshaIcon, MosqueIcon } from './icons';

interface PrayerTimesDisplayProps {
  prayerTimes: PrayerTimes;
  settings: PrayerSettings;
}

const prayerIcons: Record<PrayerName, React.ElementType> = {
  fajr: FajrIcon,
  dhuhr: DhuhrIcon,
  asr: AsrIcon,
  maghrib: MaghribIcon,
  isha: IshaIcon,
};

// Helper to convert "HH:mm" string to a Date object for today
const timeToDate = (timeStr: string, date: Date = new Date()): Date => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const newDate = new Date(date);
  newDate.setHours(hours, minutes, 0, 0);
  return newDate;
};

const PrayerTimesDisplay: React.FC<PrayerTimesDisplayProps> = ({ prayerTimes, settings }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000); // Update every second
    return () => clearInterval(timer);
  }, []);

  const sortedPrayers = useMemo(() => {
    return (Object.keys(prayerTimes) as (keyof PrayerTimes)[])
      .filter(p => p !== 'sunrise')
      .map(name => ({
        name: name as PrayerName,
        time: prayerTimes[name],
        date: timeToDate(prayerTimes[name], currentTime),
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [prayerTimes, currentTime]);

  const nextPrayer = useMemo(() => {
    const now = currentTime.getTime();
    let next = sortedPrayers.find(p => p.date.getTime() > now);
    // If no prayer is next, it means next prayer is Fajr of the next day
    if (!next) {
      const nextDayFajr = sortedPrayers[0];
      const nextDay = new Date(currentTime);
      nextDay.setDate(nextDay.getDate() + 1);
      next = {
        ...nextDayFajr,
        date: timeToDate(nextDayFajr.time, nextDay),
      };
    }
    return next;
  }, [currentTime, sortedPrayers]);
  
  const otherPrayers = useMemo(() => {
    return sortedPrayers.filter(p => p.name !== nextPrayer?.name);
  }, [sortedPrayers, nextPrayer]);
  

  // Effect for simulating silent mode
  useEffect(() => {
     sortedPrayers.forEach(prayer => {
        const prayerName = prayer.name;
        const prayerTime = prayer.time;
        const setting = settings[prayerName];
        if (!setting || !setting.enabled) return;

        const prayerDate = timeToDate(prayerTime, currentTime);

        const iqamaDelay = prayerName === 'maghrib' ? 5 : 10;
        const silenceDuration = setting.duration;
        
        const silenceStartTime = new Date(prayerDate.getTime() + iqamaDelay * 60 * 1000);
        const silenceEndTime = new Date(silenceStartTime.getTime() + silenceDuration * 60 * 1000);

        // Log start of silent mode
        if (currentTime.getTime() >= silenceStartTime.getTime() && currentTime.getTime() < silenceStartTime.getTime() + 1000) {
             console.log(`[${currentTime.toLocaleTimeString()}] SIMULATING: Phone set to SILENT for ${PRAYER_NAMES[prayerName]}`);
        }
        
        // Log end of silent mode
        if (currentTime.getTime() >= silenceEndTime.getTime() && currentTime.getTime() < silenceEndTime.getTime() + 1000) {
            console.log(`[${currentTime.toLocaleTimeString()}] SIMULATING: Phone sound RESTORED after ${PRAYER_NAMES[prayerName]}`);
        }
    });
  }, [currentTime, prayerTimes, settings, sortedPrayers]);

  if (!nextPrayer) return null; // Should not happen with the logic above

  return (
    <div className="space-y-6">
      {/* Next Prayer Highlight Card */}
      <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-6 shadow-lg text-white">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-lg font-semibold">{PRAYER_NAMES[nextPrayer.name]}</p>
            <p className="text-sm opacity-80">الصلاة القادمة</p>
          </div>
          <MosqueIcon className="w-12 h-12 opacity-30" />
        </div>
        <div className="text-center my-4">
          <h2 className="text-6xl font-bold tracking-wider">{nextPrayer.time}</h2>
        </div>
      </div>

      {/* Other Prayers List */}
      <div className="space-y-3">
        {otherPrayers.map((prayer) => {
            const Icon = prayerIcons[prayer.name];
            return (
                 <div key={prayer.name} className="bg-gray-800 rounded-lg p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Icon className="w-6 h-6 text-gray-400" />
                        <span className="text-lg font-semibold text-gray-200">{PRAYER_NAMES[prayer.name]}</span>
                    </div>
                    <span className="text-xl font-bold text-gray-300 tracking-wider">{prayer.time}</span>
                </div>
            );
        })}
      </div>
    </div>
  );
};

export default PrayerTimesDisplay;