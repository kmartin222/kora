/** Best-effort current position — resolves to null (never rejects) if
 * geolocation isn't available, permission is denied, or it times out. The
 * QR-connect workflow records location when it can get it, but never blocks
 * the workflow on having it. */
export function getCurrentPositionSafe(timeoutMs = 6000): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => resolve(null),
      { timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}
