// src/pages/LandingPage.tsx
import React from "react";
import { Link } from "react-router-dom";
import { Code2, Trophy, Users } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="landing-container">
      <section className="hero">
        <h1 className="hero-title">
          Welcome to <span className="brand">ByteKid 🚀</span>
        </h1>
        <p className="hero-subtitle">
          Sharpen your coding skills with fun and interactive challenges.
        </p>
        <Link to="/playground" className="cta-btn">
          Start Coding
        </Link>
      </section>

      <section className="features">
        <div className="feature-card">
          <div className="feature-icon" aria-hidden="true">
            <Code2 size={22} />
          </div>
          <h3>Interactive Playground</h3>
          <p>Practice coding with instant feedback and test cases.</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon" aria-hidden="true">
            <Trophy size={22} />
          </div>
          <h3>Earn Points & Badges</h3>
          <p>Level up as you complete challenges and unlock badges.</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon" aria-hidden="true">
            <Users size={22} />
          </div>
          <h3>Compete on Leaderboards</h3>
          <p>Challenge your friends and climb the ranks!</p>
        </div>
      </section>
    </div>
  );
}
