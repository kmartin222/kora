import * as React from "react";

const OnlineStatusContext = React.createContext<boolean | null>(null);

export function OnlineStatusProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = React.useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  React.useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return <OnlineStatusContext.Provider value={isOnline}>{children}</OnlineStatusContext.Provider>;
}

export function useOnlineStatus() {
  const ctx = React.useContext(OnlineStatusContext);
  if (ctx === null) throw new Error("useOnlineStatus must be used within OnlineStatusProvider");
  return ctx;
}
