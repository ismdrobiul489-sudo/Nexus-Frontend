import React, { useState, useEffect } from 'react';
import { ArrowLeft, Clock, Globe, Save, Check, Monitor } from 'lucide-react';
import { storageService } from '../services/storageService';
import { AppSettings } from '../types';

interface TimeSettingScreenProps {
  onBack: () => void;
}

const AVAILABLE_ZONES = [
  'Asia/Dhaka',
  'America/New_York',
  'Europe/London',
  'Asia/Tokyo',
  'Australia/Sydney',
  'UTC'
];

const TimeSettingScreen: React.FC<TimeSettingScreenProps> = ({ onBack }) => {
  const [settings, setSettings] = useState<AppSettings>(storageService.getSettings());
  const [selectedZone, setSelectedZone] = useState(settings.timeZone || 'Asia/Dhaka');
  const [timeString, setTimeString] = useState('');
  const [dateString, setDateString] = useState('');

  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const timeOptions: Intl.DateTimeFormatOptions = {
          timeZone: selectedZone,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        };
        const dateOptions: Intl.DateTimeFormatOptions = {
          timeZone: selectedZone,
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        };

        setTimeString(now.toLocaleTimeString('en-US', timeOptions));
        setDateString(now.toLocaleDateString('en-US', dateOptions));
      } catch (e) {
        setTimeString("Invalid Timezone");
      }
    };

    updateTime(); // Initial
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [selectedZone]);

  const handleSave = () => {
    const newSettings = { ...settings, timeZone: selectedZone };
    storageService.saveSettings(newSettings);
    onBack();
  };

  const handleUseLocal = () => {
    const systemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setSelectedZone(systemZone);
    // We do NOT save automatically, as requested by user ("Save na korle kaj hobe na")
    // But we select it so they can preview/save.
  };

  const displayZones = Array.from(new Set([...AVAILABLE_ZONES, selectedZone])).sort();

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white px-4 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors">
            <ArrowLeft size={24} className="text-gray-700" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Time Zone Settings</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleUseLocal}
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-2 rounded-lg font-medium text-sm flex items-center gap-2 border border-gray-300 transition-colors"
            title="Detect & Select System Time Zone"
          >
            <Monitor size={16} /> Local
          </button>
          <button
            onClick={handleSave}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2"
          >
            <Save size={16} /> Save
          </button>
        </div>
      </div>

      <div className="p-6 space-y-8 flex-1 overflow-y-auto">

        {/* Live Clock Display */}
        <div className="flex flex-col items-center justify-center bg-white rounded-2xl p-8 shadow-sm border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500"></div>
          <div className="text-gray-400 font-medium text-sm mb-2 flex items-center gap-2">
            <Globe size={16} /> Current Time in {selectedZone.split('/')[1]?.replace('_', ' ')}
          </div>
          <div className="text-4xl sm:text-5xl font-mono font-bold text-gray-800 tracking-wider mb-2 text-center">
            {timeString || "--:--:--"}
          </div>
          <div className="text-blue-500 font-medium">
            {dateString}
          </div>
        </div>

        {/* Configuration */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Select Time Zone</label>
            <div className="relative">
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="w-full bg-white border border-gray-200 text-gray-800 text-base rounded-xl p-4 pr-10 outline-none focus:ring-2 focus:ring-blue-500 appearance-none shadow-sm cursor-pointer"
              >
                {displayZones.map(zone => (
                  <option key={zone} value={zone}>{zone} ({zone.split('/')[1]?.replace('_', ' ') || 'Local'})</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                <Clock size={20} />
              </div>
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3">
            <div className="mt-1">
              <Globe size={20} className="text-blue-500" />
            </div>
            <div className="text-sm text-blue-800 leading-relaxed">
              <span className="font-bold">Note:</span> This setting determines the base time zone for ALL scheduled tasks and quiet hours across the application. Use this for posting content targeting different countries.
            </div>
          </div>
        </div>

      </div>

      <div className="p-6 border-t border-gray-200 bg-white sticky bottom-0">
        <button
          onClick={handleSave}
          className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold shadow-lg hover:bg-black transition-transform active:scale-[0.98] flex items-center justify-center gap-2"
        >
          <Save size={20} /> Save Configuration
        </button>
      </div>
    </div>
  );
};

export default TimeSettingScreen;