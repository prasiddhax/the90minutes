// A random id saved in the visitor's browser, so each device can vote once per match.
export function getDeviceId() {
  const KEY = "t90-device";
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}
