import { useState, useEffect, useCallback } from 'react';
import API from '../api/axios';

// Live list of service categories, shared by every page that shows them.
//  - refreshes every 15 seconds and whenever the browser tab gets focus
//  - updates instantly in all open tabs when the admin adds/deletes a category
const REFRESH_MS = 15000;
const CHANNEL_NAME = 'sahaay-categories';
const STORAGE_KEY = 'sahaayCategoriesChanged';

// Call after creating / deleting a category so other open tabs refresh immediately
export const notifyCategoriesChanged = () => {
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage('changed');
    channel.close();
  } catch {
    // BroadcastChannel not supported: fall back to the storage event
  }
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // storage blocked - the 15s refresh still picks the change up
  }
};

const useCategories = () => {
  const [categories, setCategories] = useState([]);

  const refresh = useCallback(async () => {
    try {
      const { data } = await API.get('/workers/categories');
      setCategories(Array.isArray(data) ? data : []);
    } catch {
      // keep the last known list if the request fails
    }
  }, []);

  useEffect(() => {
    // first load happens asynchronously (after the request), not during render
    const firstLoad = setTimeout(refresh, 0);
    const timer = setInterval(refresh, REFRESH_MS);
    const onFocus = () => refresh();
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) refresh();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', onStorage);

    let channel;
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = () => refresh();
    } catch {
      channel = null;
    }

    return () => {
      clearTimeout(firstLoad);
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, [refresh]);

  return { categories, categoryNames: categories.map((c) => c.name), refresh };
};

export default useCategories;
