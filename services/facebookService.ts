import { storageService } from './storageService';

// --- Mock Service for Page Access Validation ---
export const validatePageAccess = async (accessToken: string, pageId: string): Promise<boolean> => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Mock Logic: Check token length > 100 and pageId existence
  if (pageId && accessToken && accessToken.length > 100) {
    return true;
  } else {
    return false;
  }
};

/**
 * Uploads a video via URL to Facebook (Delegates to Backend)
 */
export const uploadVideoWithUrl = async (pageId: string, accessToken: string, videoUrl: string, title: string, description: string) => {
  const backendUrl = storageService._getApiUrl();
  const formData = new FormData();
  formData.append('caption', description);
  formData.append('videoTitle', title);
  formData.append('accounts', JSON.stringify([pageId]));
  formData.append('videoType', 'regular');
  formData.append('hfUrl', videoUrl);

  // Note: manual-publish endpoint handles the 'FB_PUBLISH' job creation or direct publish
  const response = await fetch(`${backendUrl}/api/manual-publish`, {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Facebook Upload Failed');
  }
  return await response.json();
};

/**
 * Uploads a Reel via URL to Facebook (Delegates to Backend)
 */
export const uploadReelWithUrl = async (pageId: string, accessToken: string, videoUrl: string, caption: string) => {
  const backendUrl = storageService._getApiUrl();
  const formData = new FormData();
  formData.append('caption', caption);
  formData.append('accounts', JSON.stringify([pageId]));
  formData.append('videoType', 'reel');
  formData.append('hfUrl', videoUrl);

  const response = await fetch(`${backendUrl}/api/manual-publish`, {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Facebook Reel Upload Failed');
  }
  return await response.json();
};
