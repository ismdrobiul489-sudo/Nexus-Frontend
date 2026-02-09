import React from 'react';
import { Rss, PenTool, Home, Settings, Bot, Video, BarChart3 } from 'lucide-react';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'rss', label: 'RSS', icon: Rss },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'generator', label: 'Create', icon: PenTool },
    { id: 'automation', label: 'Assistants', icon: Bot },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="bg-white dark:bg-[#1C1E21] border-t border-gray-200 dark:border-[#3b4354] w-full flex items-center justify-around z-[100] pt-3 pb-safe min-h-[4rem]">
      {navItems.map((item) => (
        <button
          key={item.id}
          onClick={() => setActiveTab(item.id)}
          className={`group flex flex-col items-center justify-center w-full h-full transition-colors duration-200 ${activeTab === item.id
            ? 'text-blue-600 dark:text-blue-400'
            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
        >
          <item.icon
            size={24}
            strokeWidth={activeTab === item.id ? 2.5 : 2}
            className={`mb-1 ${activeTab === item.id
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200'
              }`}
          />
          <span className={`text-[10px] font-medium ${activeTab === item.id
            ? 'text-blue-600 dark:text-blue-400'
            : 'text-gray-500 dark:text-gray-400'
            }`}>
            {item.label}
          </span>
        </button>
      ))}
    </nav>
  );
};

export default Navigation;