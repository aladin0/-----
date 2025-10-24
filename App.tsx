import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { City, PrayerTimes, PrayerSettings, PrayerName, PrayerSetting } from './types';
import { fetchPrayerTimesForCity } from './services/prayerTimesService';
import { HomeIcon, SettingsIcon, SpinnerIcon } from './components/icons';
import { PRAYER_NAMES } from './constants';
import LocationManager from './components/LocationManager';
import PrayerTimesDisplay from './components/PrayerTimesDisplay';

type Page = 'home' | 'settings';

const SettingsPage: React.FC<{
  settings: PrayerSettings;
  onSettingChange: (prayer: PrayerName, newSetting: Partial<PrayerSetting>) => void;
}> = ({ settings, onSettingChange }) => {

  const handleToggle = (prayerName: PrayerName) => {
    onSettingChange(prayerName, { enabled: !settings[prayerName].enabled });
  };
  
  const handleDurationChange = (prayerName: PrayerName, e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    onSettingChange(prayerName, { duration: isNaN(value) ? 10 : Math.max(0, value) });
  };
    
  return (
    <div className="p-4 sm:p-6 text-slate-100">
      <h2 className="text-3xl font-bold text-amber-400 mb-6 text-center">الإعدادات</h2>
      <div className="space-y-4 max-w-lg mx-auto">
        {(Object.keys(PRAYER_NAMES) as (PrayerName | 'sunrise' )[]).filter((p): p is PrayerName => p !== 'sunrise').map(prayerName => (
          <div key={prayerName} className={`p-4 rounded-lg transition-opacity ${settings[prayerName].enabled ? 'bg-gray-800' : 'bg-gray-800/50 opacity-80'}`}>
            <div className="flex justify-between items-center">
              <span className="text-xl font-semibold text-gray-200">{PRAYER_NAMES[prayerName]}</span>
              <div className="flex items-center gap-3">
                <label htmlFor={`toggle-${prayerName}`} className="text-sm text-gray-400">التفعيل</label>
                <button
                  id={`toggle-${prayerName}`}
                  onClick={() => handleToggle(prayerName)}
                  className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${settings[prayerName].enabled ? 'bg-amber-500' : 'bg-gray-600'}`}
                >
                  <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${settings[prayerName].enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>
            {settings[prayerName].enabled && (
              <div className="mt-4 flex items-center gap-3 border-t border-gray-700 pt-4">
                <label htmlFor={`duration-${prayerName}`} className="text-sm text-gray-400">مدة الصمت (دقائق):</label>
                <input 
                  type="number"
                  id={`duration-${prayerName}`}
                  value={settings[prayerName].duration}
                  onChange={(e) => handleDurationChange(prayerName, e)}
                  min="1"
                  max="60"
                  className="w-20 bg-gray-900 text-amber-50 text-center border border-gray-700 rounded-md focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const BottomNav: React.FC<{ currentPage: Page; onPageChange: (page: Page) => void; }> = ({ currentPage, onPageChange }) => {
    const navItems = [
        { page: 'home', icon: HomeIcon, label: 'الرئيسية' },
        { page: 'settings', icon: SettingsIcon, label: 'الإعدادات' },
    ] as const;

    return (
        <nav className="fixed bottom-0 left-0 right-0 h-20 bg-gray-900/80 backdrop-blur-lg border-t border-amber-500/20 flex justify-around items-center max-w-2xl mx-auto">
            {navItems.map(item => (
                <button
                    key={item.page}
                    onClick={() => onPageChange(item.page)}
                    className={`flex flex-col items-center justify-center w-full transition-colors duration-200 ${
                        currentPage === item.page ? 'text-amber-400' : 'text-gray-400 hover:text-amber-300'
                    }`}
                >
                    <item.icon className="w-8 h-8 mb-1" isActive={currentPage === item.page} />
                    <span className="text-xs font-semibold">{item.label}</span>
                </button>
            ))}
        </nav>
    );
};

const AppHeader: React.FC<{ city: City | null; onCityChange: () => void }> = ({ city, onCityChange }) => {
    const today = new Date();
    const formattedDate = new Intl.DateTimeFormat('ar-DZ', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).format(today);

    if (!city) return null;

    return (
        <header className="text-center pt-4 pb-6">
            <p className="text-base text-gray-400">{formattedDate}</p>
            <div className="flex items-center justify-center gap-2">
                <h1 className="text-2xl font-bold text-gray-200">{city.name}</h1>
                <button
                    onClick={onCityChange}
                    className="text-xs text-amber-400 hover:text-amber-200 transition-colors duration-200"
                >
                    (تغيير)
                </button>
            </div>
        </header>
    );
}

const App: React.FC = () => {
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>('home');
  
  const initialSettings: PrayerSettings = useMemo(() => ({
    fajr: { enabled: true, duration: 10 },
    dhuhr: { enabled: true, duration: 10 },
    asr: { enabled: true, duration: 10 },
    maghrib: { enabled: true, duration: 10 },
    isha: { enabled: true, duration: 10 },
  }), []);

  const [settings, setSettings] = useState<PrayerSettings>(initialSettings);
  
  const handleSettingChange = useCallback((prayer: PrayerName, newSetting: Partial<PrayerSetting>) => {
    setSettings(prev => ({
      ...prev,
      [prayer]: { ...prev[prayer], ...newSetting },
    }));
  }, []);

  useEffect(() => {
    const fetchTimes = async () => {
      if (!selectedCity) {
          setIsLoading(false);
          return;
      }
      
      setIsLoading(true);
      setError(null);
      setPrayerTimes(null);

      try {
        const times = await fetchPrayerTimesForCity(selectedCity);
        setPrayerTimes(times);
      } catch (err) {
        setError('حدث خطأ أثناء جلب مواقيت الصلاة. قد تكون البيانات المعروضة تقريبية.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTimes();
  }, [selectedCity]);

  const handleCitySelect = useCallback((city: City) => {
    setSelectedCity(city);
    setCurrentPage('home');
  }, []);
  
  const handleCityChange = () => {
      setSelectedCity(null);
      setPrayerTimes(null);
  }

  const renderContent = () => {
    if (isLoading && selectedCity) {
      return (
        <div className="flex flex-col items-center justify-center h-64 text-amber-300">
          <SpinnerIcon className="w-12 h-12 animate-spin" />
          <p className="mt-4 text-lg">جاري تحميل المواقيت...</p>
        </div>
      );
    }
    if (error) {
       return (
        <div className="text-center text-yellow-400 bg-yellow-900/20 rounded-lg p-4 m-4">
          <p>{error}</p>
        </div>
      );
    }
    if (prayerTimes && selectedCity) {
      switch(currentPage) {
        case 'home':
          return <PrayerTimesDisplay prayerTimes={prayerTimes} settings={settings} />;
        case 'settings':
          return <SettingsPage settings={settings} onSettingChange={handleSettingChange} />;
        default:
          return null;
      }
    }
    return null;
  };

  return (
    <div className="min-h-screen text-slate-100 p-4 pb-24 flex flex-col items-center">
      <div className="w-full max-w-2xl mx-auto">
        {!selectedCity ? (
            <LocationManager onCitySelect={handleCitySelect} />
        ) : (
          <>
            <AppHeader city={selectedCity} onCityChange={handleCityChange} />
            <main>
              {renderContent()}
            </main>
            <BottomNav currentPage={currentPage} onPageChange={setCurrentPage} />
          </>
        )}
      </div>
    </div>
  );
};

export default App;