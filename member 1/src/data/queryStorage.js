export const FACULTY_QUERY_STORAGE_KEY = "edulink-faculty-queries";
export const MENTOR_SUPPORT_STORAGE_KEY = "edulink-mentor-support";

function loadItems(storageKey) {
  try {
    const storedItems = window.localStorage.getItem(storageKey);
    if (!storedItems) return [];

    const parsedItems = JSON.parse(storedItems);
    return Array.isArray(parsedItems) ? parsedItems : [];
  } catch (error) {
    console.error(`Unable to read saved items from ${storageKey}.`, error);
    return [];
  }
}

function saveItems(storageKey, items) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  } catch (error) {
    console.error(`Unable to save items to ${storageKey}.`, error);
    throw new Error("The browser could not save this request.");
  }
}

export function loadFacultyQueries() {
  return loadItems(FACULTY_QUERY_STORAGE_KEY);
}

export function saveFacultyQueries(queries) {
  saveItems(FACULTY_QUERY_STORAGE_KEY, queries);
}

export function loadMentorSupportRequests() {
  return loadItems(MENTOR_SUPPORT_STORAGE_KEY);
}

export function saveMentorSupportRequests(requests) {
  saveItems(MENTOR_SUPPORT_STORAGE_KEY, requests);
}

