import express from "express";
import { getAllDemoProgress, getDemoProgress } from "../controllers/progress.controller.js";

const router = express.Router();

const demoPlayers = [
  { name: "Ava", points: 50 },
  { name: "Milo", points: 40 },
  { name: "Zara", points: 30 },
];

router.get("/", (req, res) => {
  const current = getDemoProgress();
  const savedPlayers = getAllDemoProgress();
  const byName = new Map();

  for (const player of demoPlayers) {
    byName.set(player.name, { ...player });
  }

  for (const saved of savedPlayers) {
    byName.set(saved.name, {
      name: saved.name,
      points: saved.points,
      isCurrentPlayer: saved.name === current.name,
    });
  }

  if (!byName.has(current.name)) {
    byName.set(current.name, {
      name: current.name || "You",
      points: current.points || 0,
      isCurrentPlayer: true,
    });
  }

  const players = Array.from(byName.values());

  res.json(
    players
      .sort((a, b) => b.points - a.points)
      .map((player, index) => ({ ...player, rank: index + 1 }))
  );
});

export default router;
