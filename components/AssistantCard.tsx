import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { FlowConfig } from '../types';

interface AssistantCardProps {
  assistant: FlowConfig;
  onToggle: (id: string, newState: boolean) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const AssistantCard: React.FC<AssistantCardProps> = ({ assistant, onToggle, onEdit, onDelete }) => {
  // Force re-render every 10s to keep "Next Time" accurate
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 10000);
    return () => clearInterval(timer);
  }, []);

  // Deterministic Gradient based on ID for consistency
  const getGradient = (id: string) => {
    const gradients = [
      ['#3B82F6', '#10B981'], // Blue Green
      ['#8B5CF6', '#EC4899'], // Purple Pink
      ['#F59E0B', '#EF4444'], // Amber Red
      ['#6366f1', '#8b5cf6'], // Indigo Purple
      ['#14b8a6', '#0ea5e9'], // Teal Sky
    ];
    const charCode = id.charCodeAt(id.length - 1);
    return gradients[charCode % gradients.length];
  };

  const colors = getGradient(assistant.id);
  const gradientStyle = {
    background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`
  };

  let statusText = assistant.postingTime;

  if (assistant.sourceType === 'RSS') {
    statusText = "Real-time";
  } else if (assistant.sourceType === 'AI_TOPIC') {
    if (assistant.fixedTimes && assistant.fixedTimes.length > 0) {
      // Calculate Next Time dynamically
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      const sortedTimes = [...assistant.fixedTimes].sort((a, b) => {
        const [h1, m1] = a.split(':').map(Number);
        const [h2, m2] = b.split(':').map(Number);
        return (h1 * 60 + m1) - (h2 * 60 + m2);
      });

      let nextTime = sortedTimes.find(t => {
        const [h, m] = t.split(':').map(Number);
        return (h * 60 + m) >= currentMinutes;
      });

      if (!nextTime) {
        nextTime = sortedTimes[0] + ' (Tomorrow)';
      }

      // Convert 24h to 12h for display
      const [h, m] = (nextTime.split(' ')[0]).split(':').map(Number);
      const suffix = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;

      const isNow = (h * 60 + m) === currentMinutes;
      const displayTime = `${h12}:${m.toString().padStart(2, '0')} ${suffix}${nextTime.includes('Tom') ? ' (Tom)' : ''}${isNow ? ' (Running Now)' : ''}`;

      statusText = `Next: ${displayTime}`;
    }
  } else if (assistant.scheduleFrequency === 'Hourly') {
    statusText = `Every ${assistant.postingTime.replace(/\D/g, '')} hrs`;
  }

  return (
    <div className="mb-3 animate-fade-in relative group overflow-hidden rounded-xl border border-gray-200 dark:border-[#2A2A2A] shadow-lg">

      {/* Swipe Container */}
      <div className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide">

        {/* Main Card Content */}
        <div className="min-w-full snap-center bg-white dark:bg-[#1F1F1F] p-3 flex items-center justify-between">

          {/* Left Section: Icon & Source Badge */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="relative shrink-0">
              {/* Gradient Icon */}
              <div className="w-10 h-10 rounded-full shadow-inner" style={gradientStyle} />

              {/* Source Badge */}
              <div className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide shadow-sm whitespace-nowrap ${assistant.sourceType === 'RSS'
                ? 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-[#1E3A8A] dark:text-[#BFDBFE] dark:border-[#3B82F6]/30'
                : assistant.sourceType === 'AI_TOPIC'
                  ? 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-[#581C87] dark:text-[#E9D5FF] dark:border-[#A855F7]/30'
                  : assistant.sourceType === 'VIDEO_AUTOMATION'
                    ? 'bg-red-100 text-red-800 border-red-200 dark:bg-[#7f1d1d] dark:text-[#fecaca] dark:border-[#f87171]/30'
                    : 'bg-green-100 text-green-800 border-green-200 dark:bg-[#064e3b] dark:text-[#a7f3d0] dark:border-[#10b981]/30'
                }`}>
                {assistant.sourceType.replace('_', ' ')}
              </div>
            </div>

            {/* Center Section: Text */}
            <div className="flex-1 min-w-0">
              <h3 className="text-gray-900 dark:text-white font-semibold text-base truncate leading-tight">
                {assistant.name}
              </h3>
              <p className="text-gray-500 dark:text-[#A0A0A0] text-xs truncate mt-0.5 font-medium flex items-center gap-1">
                {assistant.isActive ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block animate-pulse" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400 dark:bg-gray-600 inline-block" />
                )}
                {statusText}
              </p>
            </div>
          </div>

          {/* Right Section: Actions */}
          <div className="flex items-center gap-3 ml-2">
            {/* Toggle Switch */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggle(assistant.id, !assistant.isActive);
              }}
              className={`w-10 h-5 rounded-full p-1 transition-colors duration-200 ease-in-out relative ${assistant.isActive ? 'bg-green-500' : 'bg-gray-300 dark:bg-[#3A3B3C]'
                }`}
              aria-label={assistant.isActive ? "Deactivate assistant" : "Activate assistant"}
            >
              <div className={`bg-white w-3 h-3 rounded-full shadow-sm transform transition-transform duration-200 ${assistant.isActive ? 'translate-x-5' : 'translate-x-0'
                }`} />
            </button>

            {/* Edit Icon */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(assistant.id);
              }}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-[#A0A0A0] dark:hover:text-white dark:hover:bg-[#3A3B3C] rounded-full transition-colors"
            >
              <Edit2 size={16} />
            </button>
          </div>
        </div>

        {/* Delete Action (Revealed on Swipe) */}
        <div className="min-w-[80px] bg-red-600 snap-center flex items-center justify-center">
          <button
            onClick={() => onDelete(assistant.id)}
            className="w-full h-full flex flex-col items-center justify-center text-white"
          >
            <Trash2 size={24} />
            <span className="text-[10px] font-bold mt-1">DELETE</span>
          </button>
        </div>

      </div>

      {/* Swipe Hint */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-gray-700/30 rounded-full mr-1 pointer-events-none opacity-50" />
    </div>
  );
};

export default AssistantCard;