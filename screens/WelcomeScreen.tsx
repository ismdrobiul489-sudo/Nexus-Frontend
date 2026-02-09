import React from 'react';
import { Sparkles, ArrowRight, Activity, Globe } from 'lucide-react';

interface WelcomeScreenProps {
  onStart: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  return (
    <div className="relative flex flex-col items-center justify-center gap-8 min-h-full bg-[#0F172A] text-white p-6 overflow-y-auto">

      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-20%] w-[70%] h-[50%] bg-blue-500/20 blur-[100px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-20%] w-[70%] h-[50%] bg-purple-500/20 blur-[100px] rounded-full animate-pulse delay-1000" />
      </div>

      {/* Header Section */}
      <div className="flex flex-col items-center justify-center relative z-10 w-full max-w-sm mt-10">
        <div className="mb-8 relative">
          <div className="absolute inset-0 bg-blue-500 blur-xl opacity-30 rounded-full"></div>
          <div className="relative bg-gradient-to-br from-blue-600 to-indigo-600 p-5 rounded-3xl shadow-2xl">
            <Activity size={48} className="text-white" />
          </div>
        </div>

        <h1 className="text-4xl font-black mb-3 tracking-tight text-center bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
          Nexus ASM
        </h1>
        <p className="text-base text-gray-400 text-center font-medium tracking-wide uppercase text-xs">
          Your AI-Driven Social Media Agent
        </p>
      </div>

      {/* Features Grid */}
      <div className="w-full max-w-xs mb-8 space-y-4 relative z-10">
        <FeatureItem
          icon={<Globe size={20} className="text-blue-400" />}
          title="Global Reach"
          desc="Automate across platforms"
        />
        <FeatureItem
          icon={<Sparkles size={20} className="text-purple-400" />}
          title="AI Powered"
          desc="Smart content generation"
        />
      </div>

      {/* Action Button */}
      <div className="w-full max-w-xs relative z-10 pb-4">
        <button
          onClick={onStart}
          className="group w-full bg-white text-slate-900 font-bold py-4 px-6 rounded-2xl shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:scale-[1.02] transition-all duration-300 flex items-center justify-center gap-3 active:scale-95"
        >
          <span>Get Started</span>
          <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
        </button>
        <p className="text-center text-xs text-gray-600 mt-6">
          v1.0.0 • Mobile Edition
        </p>
      </div>
    </div>
  );
};

const FeatureItem = ({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) => (
  <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/5 backdrop-blur-sm hover:bg-white/10 transition-colors">
    <div className="bg-white/10 p-2 rounded-xl">
      {icon}
    </div>
    <div>
      <h3 className="font-bold text-sm text-gray-200">{title}</h3>
      <p className="text-xs text-gray-400">{desc}</p>
    </div>
  </div>
);

export default WelcomeScreen;
