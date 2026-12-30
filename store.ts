// Storage can be full or refused. That must never stop the game: the run goes
// on in memory, and the end screen says that it could not be saved.
export let refused = false;
export function put(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    refused = false;
  } catch {
    refused = true;
  }
  return !refused;
}
