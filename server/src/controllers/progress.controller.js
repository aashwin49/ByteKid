const playerProgressMap = new Map();
let latestPlayerName = "You";

const sanitizeCompletedChallenges = (value, fallback = []) => {
  if (!Array.isArray(value)) {
    return fallback;
  }

  return Array.from(
    new Set(
      value.filter(
        (item) => typeof item === "number" && Number.isInteger(item) && item >= 0
      )
    )
  );
};

export const getDemoProgress = (playerName) => {
  const key =
    typeof playerName === "string" && playerName.trim()
      ? playerName.trim()
      : latestPlayerName;

  return (
    playerProgressMap.get(key) || {
      name: key,
      points: 0,
      completedChallenges: [],
    }
  );
};

export const getAllDemoProgress = () => Array.from(playerProgressMap.values());

export const getProgress = async (req, res) => {
  const requestedName =
    typeof req.query?.name === "string" ? req.query.name : undefined;
  const progress = getDemoProgress(requestedName);

  return res.json({
    userId: req.user?.id || "demo_user_123",
    ...progress,
    mode: "demo",
  });
};

export const saveProgress = async (req, res) => {
  const { name, points, completedChallenges } = req.body ?? {};
  const playerName =
    typeof name === "string" && name.trim() ? name.trim() : latestPlayerName;
  const existing = getDemoProgress(playerName);

  const nextPoints =
    typeof points === "number" && Number.isFinite(points) && points >= 0
      ? points
      : existing.points;

  const updated = {
    name: playerName,
    points: nextPoints,
    completedChallenges: sanitizeCompletedChallenges(
      completedChallenges,
      existing.completedChallenges
    ),
  };

  playerProgressMap.set(playerName, updated);
  latestPlayerName = playerName;

  return res.json({
    message: "Progress saved",
    progress: updated,
  });
};
