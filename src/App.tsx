import React, { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import Playground from "./pages/Playground";
import Leaderboard from "./pages/Leaderboard";
import getBadge from "./getBadge";
import { loadLocalProgress } from "./services/progressApi";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function NotFound() {
  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <p className="eyebrow">404 Error</p>
        <h1>Page Not Found</h1>
        <p>The page you are looking for does not exist or may have moved.</p>
        <div className="not-found-actions">
          <Link to="/" className="cta-btn">
            Back to Home
          </Link>
          <Link to="/playground" className="btn btn-secondary">
            Open Playground
          </Link>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [points, setPoints] = useState<number>(() => loadLocalProgress().points);

  useEffect(() => {
    localStorage.setItem("points", String(points));
  }, [points]);

  return (
    <div className="app-wrapper">
      <ScrollToTop />
      <Navbar points={points} badge={getBadge(points)} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/playground"
            element={<Playground points={points} setPoints={setPoints} />}
          />
          <Route path="/leaderboard" element={<Leaderboard points={points} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
