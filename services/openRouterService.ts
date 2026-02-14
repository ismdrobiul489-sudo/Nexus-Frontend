
import { storageService } from './storageService';
import { Capacitor } from '@capacitor/core';
import { httpClient } from '../utils/httpClient';

const callBackendAI = async (endpoint: string, payload: any) => {
  try {
    const res = await httpClient.post(`/api${endpoint}`, payload);
    const data = await res.json();
    return data.content || data;
  } catch (e: any) {
    console.error("OpenRouter Service Error:", e);
    throw new Error(e.message || "OpenRouter Backend Call Failed");
  }
}

export const validateAndFetchModels = async (apiKey: string): Promise<{ isValid: boolean, models: string[], error?: string }> => {
  try {
    const res = await httpClient.post('/api/ai/verify', { provider: "OpenRouter", apiKey });
    return await res.json();
  } catch (error: any) {
    console.error("OpenRouter Validation Error:", error);
    return { isValid: false, models: [], error: error.message };
  }
};

// --- Generic OpenRouter Generation (For Video Service) ---
export const generateContentWithOpenRouter = async (apiKey: string, prompt: string, model: string = 'openrouter/auto'): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'OpenRouter',
    apiKey,
    prompt,
    model
  });
};

export const generatePostWithOpenRouter = async (apiKey: string, prompt: string, model?: string): Promise<string> => {
  return generateContentWithOpenRouter(apiKey, `Generate a Facebook post about: ${prompt}`, model);
};

export const generatePostFromTopic = generateContentWithOpenRouter;


