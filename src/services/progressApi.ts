// Define explicit interfaces for your payloads
export interface LocalProgress {
  points: number;
  completedChallenges: number[]; // Array of challenge indices
}

export interface SyncPayload extends LocalProgress {
  name: string;
}

export interface LeaderboardEntry {
  name: string;
  points: number;
  isCurrentPlayer?: boolean;
  rank?: number;
}

export interface SyncResponse {
  offline?: boolean;
  localOnly?: boolean;
  error?: string;
  progress?: SyncPayload;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  synced: boolean;
  localOnly: boolean;
}

const getApiBaseUrl = (): string | null => {
  const configuredUrl = import.meta.env?.VITE_API_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }

  if (import.meta.env?.DEV) {
    return "http://localhost:5001/api";
  }

  return null;
};

const API_BASE_URL = getApiBaseUrl();
const PLAYER_NAME_KEY = "playerName";
const CODE_BY_CHALLENGE_KEY = "challengeCodeByIndex";

export const getPlayerName = (): string => {
  const savedName = localStorage.getItem(PLAYER_NAME_KEY);

  if (savedName && savedName.trim()) {
    return savedName;
  }

  const defaultName = `Coder ${Math.floor(1000 + Math.random() * 9000)}`;
  localStorage.setItem(PLAYER_NAME_KEY, defaultName);
  return defaultName;
};

export const loadLocalProgress = (): LocalProgress => {
  const rawPoints = Number.parseInt(localStorage.getItem("points") || "0", 10);
  const points = Number.isFinite(rawPoints) && rawPoints >= 0 ? rawPoints : 0;

  let completedChallenges: number[] = [];
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem("completedChallenges") || "[]"
    );
    if (Array.isArray(parsed)) {
      completedChallenges = Array.from(
        new Set(
          parsed.filter(
            (item): item is number =>
              typeof item === "number" && Number.isInteger(item) && item >= 0
          )
        )
      );
    }
  } catch {
    completedChallenges = [];
  }

  return { points, completedChallenges };
};

export const saveLocalProgress = ({ points, completedChallenges }: LocalProgress): void => {
  const safePoints = Number.isFinite(points) && points >= 0 ? points : 0;
  const safeCompleted = Array.from(
    new Set(
      completedChallenges.filter(
        (item) => typeof item === "number" && Number.isInteger(item) && item >= 0
      )
    )
  );
  localStorage.setItem("points", String(safePoints));
  localStorage.setItem("completedChallenges", JSON.stringify(safeCompleted));
};

export const loadSavedCodeMap = (): Record<number, string> => {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(CODE_BY_CHALLENGE_KEY) || "{}"
    );
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const result: Record<number, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const index = Number.parseInt(key, 10);
      if (Number.isInteger(index) && index >= 0 && typeof value === "string") {
        result[index] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
};

export const saveCodeMap = (codeMap: Record<number, string>): void => {
  localStorage.setItem(CODE_BY_CHALLENGE_KEY, JSON.stringify(codeMap));
};

export const clearSavedCodeMap = (): void => {
  localStorage.removeItem(CODE_BY_CHALLENGE_KEY);
};

export const syncProgress = async ({ points, completedChallenges }: LocalProgress): Promise<SyncResponse> => {
  const payload: SyncPayload = {
    name: getPlayerName(),
    points,
    completedChallenges,
  };

  if (!API_BASE_URL) {
    return { offline: true, localOnly: true, progress: payload };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error("Progress sync failed");
    }

    return await response.json();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return { offline: true, error: errorMessage, progress: payload };
  }
};

const buildFallbackLeaderboard = (): LeaderboardEntry[] => {
  const localProgress = loadLocalProgress();

  return [
    { name: "Ava", points: 50 },
    { name: "Milo", points: 40 },
    { name: "Zara", points: 30 },
    { name: getPlayerName(), points: localProgress.points, isCurrentPlayer: true },
  ];
};

export const fetchLeaderboard = async (): Promise<LeaderboardResponse> => {
  if (!API_BASE_URL) {
    return {
      entries: buildFallbackLeaderboard(),
      synced: false,
      localOnly: true,
    };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/leaderboard`);

    if (!response.ok) {
      throw new Error("Leaderboard unavailable");
    }

    const entries: LeaderboardEntry[] = await response.json();
    return {
      entries,
      synced: true,
      localOnly: false,
    };
  } catch {
    return {
      entries: buildFallbackLeaderboard(),
      synced: false,
      localOnly: false,
    };
  }
};
