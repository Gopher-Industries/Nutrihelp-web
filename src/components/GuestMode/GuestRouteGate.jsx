import React, { useContext, useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { UserContext } from "../../context/user.context";
import {
  GUEST_BLOCKED_MESSAGE,
  GUEST_HOME_PATH,
  isGuestModeEnabled,
  isRouteAllowedForGuest,
} from "../../utils/guestMode";

/**
 * Wraps the app routes. For a guest on a page that is not in
 * GUEST_ALLOWED_ROUTES it renders a redirect to /home (with a short message)
 * instead of the page, so the blocked page never mounts. For everyone else,
 * and whenever the guest flag is off, it renders its children untouched.
 */
export default function GuestRouteGate({ children }) {
  const { currentUser } = useContext(UserContext);
  const { pathname } = useLocation();

  const blocked =
    isGuestModeEnabled() &&
    Boolean(currentUser?.isGuest) &&
    !isRouteAllowedForGuest(pathname);

  useEffect(() => {
    if (blocked) {
      toast.info(GUEST_BLOCKED_MESSAGE, { toastId: "guest-route-blocked" });
    }
  }, [blocked, pathname]);

  if (blocked) {
    return <Navigate to={GUEST_HOME_PATH} replace />;
  }

  return children;
}
