import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { UserContext } from "../../context/user.context";
import "./NotFound.css";

export default function NotFound() {
  const { currentUser } = useContext(UserContext);
  const homePath = currentUser ? "/home" : "/login";
  const homeLabel = currentUser ? "Back to Home" : "Go to Login";

  return (
    <main className="not-found">
      <div className="not-found__card">
        <p className="not-found__code" aria-hidden="true">404</p>
        <h1 className="not-found__title">Page not found</h1>
        <p className="not-found__text">
          Sorry, the page you're looking for doesn't exist or may have been moved.
        </p>
        <Link to={homePath} className="not-found__button">
          {homeLabel}
        </Link>
      </div>
    </main>
  );
}