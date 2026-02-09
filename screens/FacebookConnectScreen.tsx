import React from 'react';
import { Facebook, ArrowRight } from 'lucide-react';

interface FacebookConnectScreenProps {
  onGoToSettings: () => void;
}

const FacebookConnectScreen: React.FC<FacebookConnectScreenProps> = ({ onGoToSettings }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full p-6 pb-24">
      <div className="bg-blue-600 p-6 rounded-full mb-6 shadow-xl">
        <Facebook size={48} className="text-white" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Connect Page</h2>
      <p className="text-gray-500 text-center mb-8 max-w-xs">
        To enable publishing, please enter your Facebook Page ID and Access Token in the Settings menu.
      </p>
      
      <button
        onClick={onGoToSettings}
        className="bg-gray-900 text-white px-6 py-3 rounded-full font-medium flex items-center gap-2 shadow-lg hover:bg-gray-800 transition-transform active:scale-95"
      >
        Open Settings <ArrowRight size={18} />
      </button>
      
      <div className="mt-8 bg-blue-50 p-4 rounded-lg text-xs text-blue-800 max-w-xs">
        <strong>Note:</strong> For this V1 Basic version, you must manually generate a Page Access Token via the Facebook Graph API Explorer and paste it into Settings.
      </div>
    </div>
  );
};

export default FacebookConnectScreen;
