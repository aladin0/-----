import React, { useState, useMemo } from 'react';
import { City } from '../types';
import { ALGERIAN_CITIES } from '../constants';
import { LocationPinIcon, SpinnerIcon, SearchIcon } from './icons';

interface LocationManagerProps {
  onCitySelect: (city: City) => void;
}

const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    0.5 - Math.cos(dLat) / 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    (1 - Math.cos(dLon)) / 2;
  return R * 2 * Math.asin(Math.sqrt(a));
};

const LocationManager: React.FC<LocationManagerProps> = ({ onCitySelect }) => {
  const [isGpsLoading, setIsGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const handleGpsDetect = () => {
    setIsGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        let closestCity: City | null = null;
        let minDistance = Infinity;

        ALGERIAN_CITIES.forEach(city => {
          const distance = getDistance(latitude, longitude, city.lat, city.lon);
          if (distance < minDistance) {
            minDistance = distance;
            closestCity = city;
          }
        });

        if (closestCity) {
          onCitySelect(closestCity);
        } else {
          const defaultCity = ALGERIAN_CITIES.find(c => c.id === 16) || ALGERIAN_CITIES[0];
          onCitySelect(defaultCity);
        }
        setIsGpsLoading(false);
      },
      (error) => {
        setGpsError('لا يمكن الوصول إلى موقعك. يرجى التحقق من أذونات المتصفح.');
        console.error('Geolocation error:', error);
        setIsGpsLoading(false);
      },
      { timeout: 10000 }
    );
  };

  const filteredCities = useMemo(() => {
    if (!searchTerm) {
      return ALGERIAN_CITIES;
    }
    return ALGERIAN_CITIES.filter(city =>
      city.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  return (
    <div className="flex flex-col h-screen p-4 text-center bg-gray-900">
      <div className='flex-grow flex flex-col justify-center'>
        <h1 className="text-4xl font-bold text-amber-400 mb-2">
            اختر مدينتك
        </h1>
        <p className="text-gray-400 mb-8">
            لعرض مواقيت الصلاة بدقة
        </p>

        <div className="w-full max-w-md mx-auto">
             <button
                onClick={handleGpsDetect}
                disabled={isGpsLoading}
                className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-amber-500/10 border border-amber-500/30 text-amber-400 font-bold rounded-lg shadow-lg hover:bg-amber-500/20 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed mb-6"
            >
                {isGpsLoading ? (
                <SpinnerIcon className="w-6 h-6 animate-spin" />
                ) : (
                <LocationPinIcon className="w-6 h-6" />
                )}
                <span>{isGpsLoading ? 'جاري التحديد...' : 'استخدام الموقع الحالي (GPS)'}</span>
            </button>
            {gpsError && <p className="text-red-400 text-sm -mt-3 mb-4">{gpsError}</p>}
        </div>
      </div>


      <div className="w-full max-w-md mx-auto bg-gray-800 rounded-t-2xl p-4 flex-shrink-0 h-2/3 flex flex-col">
        <div className="relative mb-4">
            <input 
                type="text"
                placeholder="ابحث عن مدينة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg py-2 pr-10 pl-4 text-white focus:ring-amber-500 focus:border-amber-500"
            />
            <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        </div>
        <div className="overflow-y-auto flex-grow">
            {filteredCities.length > 0 ? (
                <ul className="space-y-2">
                    {filteredCities.map(city => (
                        <li key={city.id}>
                            <button 
                                onClick={() => onCitySelect(city)}
                                className="w-full text-right p-3 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                {city.name}
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-gray-500 text-center py-8">لم يتم العثور على مدن.</p>
            )}
        </div>
      </div>
    </div>
  );
};

export default LocationManager;