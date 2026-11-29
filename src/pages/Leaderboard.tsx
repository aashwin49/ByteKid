import React, { useEffect, useMemo, useState } from "react";
import getBadge from "../getBadge";
import { 
  fetchLeaderboard, 
  getPlayerName, 
  loadLocalProgress, 
  LeaderboardEntry 
} from "../services/progressApi";

interface LeaderboardProps {
  points: number;
}

export default function Leaderboard({ points }: LeaderboardProps) {
  const [players, setPlayers] = useState<LeaderboardEntry[]>([]);
  const [status, setStatus] = useState<string>("Loading leaderboard...");

  useEffect(() => {
    let isMounted = true;

    const loadLeaderboard = async () => {
      setStatus("Loading leaderboard...");
      const { entries, synced, localOnly } = await fetchLeaderboard();

      if (isMounted) {
        setPlayers(entries);
        if (synced) {
          setStatus("Leaderboard synced with server");
        } else if (localOnly) {
          setStatus("Showing local rankings");
        } else {
          setStatus("Backend offline — showing local rankings");
        }
      }
    };

    loadLeaderboard();

    return () => {
      isMounted = false;
    };
  }, [points]);

  const sortedPlayers = useMemo(() => {
    const playerName = getPlayerName();
    const localProgress = loadLocalProgress();
    const mergedPlayers = players.filter(
      (player) => !player.isCurrentPlayer && player.name !== playerName
    );

    mergedPlayers.push({
      name: playerName,
      points: Math.max(points, localProgress.points),
      isCurrentPlayer: true,
    });

    return mergedPlayers
      .sort((a, b) => b.points - a.points)
      .map((player, index) => ({ ...player, rank: index + 1 }));
  }, [players, points]);

  return (
    <div className="leaderboard-container">
      <section className="leaderboard-hero">
        <p className="eyebrow">ByteKid Rankings</p>
        <h1>Leaderboard</h1>
        <p>{status}. Complete playground challenges to move your score here.</p>
      </section>

      <div className="leaderboard-list">
        {sortedPlayers.map((player) => (
          <article
            key={`${player.isCurrentPlayer ? "self" : "player"}-${player.name}-${player.rank}`}
            className={`leaderboard-row ${player.isCurrentPlayer ? "current-player" : ""}`}
          >
            <div className="rank-badge">#{player.rank}</div>
            <div className="player-details">
              <h3>{player.name}</h3>
              <p>{getBadge(player.points)}</p>
            </div>
            <strong>{player.points} pts</strong>
          </article>
        ))}
      </div>
    </div>
  );
}
