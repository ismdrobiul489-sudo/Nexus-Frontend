
import { storageService } from './storageService';
import { Capacitor } from '@capacitor/core';
import { httpClient } from '../utils/httpClient';

const callBackendAI = async (endpoint: string, payload: any) => {
  try {
    const res = await httpClient.post(`/api${endpoint}`, payload);
    const data = await res.json();
    return data.content || data;
  } catch (e: any) {
    console.error("Groq Service Error:", e);
    throw new Error(e.message || "Groq Backend Call Failed");
  }
}

export const validateAndFetchModels = async (apiKey: string): Promise<{ isValid: boolean, models: string[], error?: string }> => {
  try {
    const res = await httpClient.post('/api/ai/verify', { provider: "Groq", apiKey });
    return await res.json();
  } catch (error: any) {
    console.error("Groq Validation Error:", error);
    return { isValid: false, models: [], error: error.message };
  }
};

// --- Groq post generation (Backend Wrapper) ---
export const generatePostWithGroq = async (apiKey: string, prompt: string, model?: string): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'Groq',
    apiKey,
    prompt: `Generate a Facebook post about: ${prompt}`,
    model: model || 'llama-3.3-70b-versatile'
  });
};

export const generatePostFromTopic = async (apiKey: string, prompt: string, model: string = 'llama-3.3-70b-versatile'): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'Groq',
    apiKey,
    prompt,
    model
  });
};

// --- Generic Groq Generation (For Video Service) ---
export const generateContentWithGroq = async (apiKey: string, prompt: string, model?: string): Promise<string> => {
  return callBackendAI('/generate-text', {
    provider: 'Groq',
    apiKey,
    prompt,
    model: model || 'llama-3.3-70b-versatile'
  });
};


