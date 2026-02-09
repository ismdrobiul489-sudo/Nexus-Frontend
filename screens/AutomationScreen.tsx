import React, { useState, useEffect } from 'react';
import { Bot, Clock, Calendar, Play, XCircle, RotateCw, Plus, Trash } from 'lucide-react';
import { storageService, STORAGE_EVENT } from '../services/storageService';
// import { queueService } from '../services/queueService';
import { AppSettings, Job } from '../types';

const AutomationScreen: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(storageService.getSettings());
  const [jobs, setJobs] = useState<Job[]>([]);
  const [newTopic, setNewTopic] = useState('');
  const [activeSection, setActiveSection] = useState<'config' | 'queue'>('config');

  const loadData = () => {
    setSettings(storageService.getSettings());
    setJobs(storageService.getJobs().sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()));
  };

  useEffect(() => {
    loadData();
    window.addEventListener(STORAGE_EVENT, loadData);
    return () => window.removeEventListener(STORAGE_EVENT, loadData);
  }, []);

  const handleSettingChange = (key: keyof AppSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    storageService.saveSettings(newSettings);
  };

  const handleAddTopic = () => {
    if (newTopic && !settings.autoTopics.includes(newTopic)) {
      handleSettingChange('autoTopics', [...settings.autoTopics, newTopic]);
      setNewTopic('');
    }
  };

  const removeTopic = (topic: string) => {
    handleSettingChange('autoTopics', settings.autoTopics.filter(t => t !== topic));
  };

  return (
    <div className="p-4 pb-24 max-w-md mx-auto bg-gray-50 dark:bg-[#101622] min-h-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <Bot className="text-purple-600" /> Automation
        </h2>
        <div className="flex bg-gray-200 dark:bg-gray-700 rounded-lg p-1">
          <button
            onClick={() => setActiveSection('config')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${activeSection === 'config' ? 'bg-white dark:bg-gray-600 shadow text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}
          >
            Config
          </button>
          <button
            onClick={() => setActiveSection('queue')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${activeSection === 'queue' ? 'bg-white dark:bg-gray-600 shadow text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}
          >
            Queue ({jobs.filter(j => j.status === 'pending').length})
          </button>
        </div>
      </div>

      {activeSection === 'config' ? (
        <div className="space-y-6">
          {/* Master Toggle */}
          <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354] flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-white">Enable Auto-Pilot</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Allow app to run jobs automatically</p>
            </div>
            <div
              onClick={() => handleSettingChange('enableAutomation', !settings.enableAutomation)}
              className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${settings.enableAutomation ? 'bg-green-500' : 'bg-gray-300'}`}
            >
              <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${settings.enableAutomation ? 'translate-x-6' : ''}`} />
            </div>
          </div>

          {/* Scheduler */}
          <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354]">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
              <Clock size={18} /> Posting Schedule
            </h3>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Start Time</label>
                <input
                  type="time"
                  value={settings.postingWindowStart}
                  onChange={(e) => handleSettingChange('postingWindowStart', e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">End Time</label>
                <input
                  type="time"
                  value={settings.postingWindowEnd}
                  onChange={(e) => handleSettingChange('postingWindowEnd', e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="flex items-center justify-between py-2 border-t border-gray-100 dark:border-[#3b4354]">
              <span className="text-sm text-gray-600 dark:text-gray-300">Auto-Publish generated posts</span>
              <input
                type="checkbox"
                checked={settings.autoPublish}
                onChange={(e) => handleSettingChange('autoPublish', e.target.checked)}
                className="w-4 h-4 text-blue-600"
              />
            </div>
          </div>

          {/* AI Topics */}
          <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354]">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
              <Calendar size={18} /> Auto-Gen Topics
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">AI will pick a topic daily to generate content.</p>

            <div className="flex gap-2 mb-3">
              <input
                type="text"
                placeholder="Add topic (e.g. Tech News)"
                className="flex-1 p-2 border rounded-lg text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
              />
              <button onClick={handleAddTopic} className="bg-purple-600 text-white p-2 rounded-lg">
                <Plus size={20} />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {settings.autoTopics.map(topic => (
                <span key={topic} className="bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 border border-purple-100 dark:border-purple-800">
                  {topic}
                  <button onClick={() => removeTopic(topic)}><XCircle size={12} /></button>
                </span>
              ))}
              {settings.autoTopics.length === 0 && <span className="text-xs text-gray-400 italic">No topics added.</span>}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Queue List */}
          {jobs.length === 0 ? (
            <div className="text-center text-gray-400 py-12">Queue is empty</div>
          ) : (
            jobs.map(job => (
              <div key={job.id} className={`bg-white dark:bg-[#1C1E21] p-3 rounded-lg shadow-sm border-l-4 ${job.status === 'pending' ? 'border-blue-400' :
                job.status === 'success' ? 'border-green-400' :
                  job.status === 'failed' ? 'border-red-400' : 'border-gray-300 dark:border-gray-600'
                }`}>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-xs text-gray-700 dark:text-gray-200">{job.type}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${job.status === 'pending' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300' :
                    job.status === 'failed' ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300' :
                      'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                    }`}>{job.status}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  Scheduled: {new Date(job.scheduledAt).toLocaleString()}
                </div>
                {job.error && <div className="text-xs text-red-500 bg-red-50 p-1 rounded mb-2">{job.error}</div>}

                <div className="flex gap-2 justify-end">
                  {/*
                  {job.status === 'pending' && (
                    <button onClick={() => queueService.cancelJob(job.id)} className="text-xs text-red-500">Cancel</button>
                  )}
                  {job.status === 'failed' && (
                    <button onClick={() => queueService.retryJob(job.id)} className="text-xs text-blue-500 flex items-center gap-1">
                      <RotateCw size={12} /> Retry
                    </button>
                  )}
                  */}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default AutomationScreen;