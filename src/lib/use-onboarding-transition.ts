import { useEffect, useRef } from "react";

/** The shell owns first-company navigation because adding it remounts the form. */
export function useOnboardingTransition(companyId: string | null, pathname: string, openDashboard: () => void) {
  const previous = useRef(companyId);
  useEffect(() => {
    if (previous.current === null && companyId !== null && pathname === "/start") openDashboard();
    previous.current = companyId;
  }, [companyId, pathname, openDashboard]);
}