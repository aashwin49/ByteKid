import React, { useEffect, useState } from "react";
import getBadge from "../getBadge";
import {
  clearSavedCodeMap,
  getPlayerName,
  loadLocalProgress,
  loadSavedCodeMap,
  saveCodeMap,
  saveLocalProgress,
  syncProgress,
} from "../services/progressApi";

interface TestCase {
  input: string;
  expected: string;
}

interface ChallengeDef {
  title: string;
  description: string;
  starterCode: string;
  testCases: TestCase[];
}

interface PlaygroundProps {
  points: number;
  setPoints: React.Dispatch<React.SetStateAction<number>>;
}

const challenges: ChallengeDef[] = [
  {
    title: "Hello World",
    description: "Print 'Hello World' to the console using console.log().",
    starterCode: `// Use console.log("...") to print in JavaScript\n`,
    testCases: [{ input: "", expected: "Hello World" }],
  },
  {
    title: "Add Two Numbers",
    description: "Create a function add(a, b) that returns their sum.",
    starterCode: `function add(a, b) {\n  // Your code here\n}`,
    testCases: [
      { input: "console.log(add(2, 3));", expected: "5" },
      { input: "console.log(add(-10, 15));", expected: "5" },
      { input: "console.log(add(0, 0));", expected: "0" },
      { input: "console.log(add(7, 8));", expected: "15" },
    ],
  },
  {
    title: "Reverse a String",
    description: "Write reverseString(str) to return the string reversed.",
    starterCode: `function reverseString(str) {\n  // Your code here\n}`,
    testCases: [
      { input: `console.log(reverseString("hello"));`, expected: "olleh" },
      { input: `console.log(reverseString("ByteKid"));`, expected: "diKetyB" },
      { input: `console.log(reverseString("12345"));`, expected: "54321" },
    ],
  },
  {
    title: "Calculate Factorial",
    description: "Implement factorial(n) to compute factorial of n.",
    starterCode: `function factorial(n) {\n  // Your code here\n}`,
    testCases: [
      { input: "console.log(factorial(0));", expected: "1" },
      { input: "console.log(factorial(1));", expected: "1" },
      { input: "console.log(factorial(4));", expected: "24" },
      { input: "console.log(factorial(5));", expected: "120" },
    ],
  },
  {
    title: "Palindrome Checker",
    description: "Build isPalindrome(str) that returns true if str is a palindrome.",
    starterCode: `function isPalindrome(str) {\n  // Your code here\n}`,
    testCases: [
      { input: `console.log(isPalindrome("madam"));`, expected: "true" },
      { input: `console.log(isPalindrome("hello"));`, expected: "false" },
      { input: `console.log(isPalindrome("racecar"));`, expected: "true" },
    ],
  },
];

const buildInitialCodeMap = (): Record<number, string> => {
  const saved = loadSavedCodeMap();
  const initialMap: Record<number, string> = {};
  challenges.forEach((item, index) => {
    initialMap[index] = saved[index] ?? item.starterCode;
  });
  return initialMap;
};

const formatLogArg = (arg: unknown): string => {
  if (typeof arg === "object" && arg !== null) {
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  }
  return String(arg);
};

export default function Playground({ points, setPoints }: PlaygroundProps) {
  const [codeByChallenge, setCodeByChallenge] = useState<Record<number, string>>(
    buildInitialCodeMap
  );
  const [output, setOutput] = useState<string>("");
  const [currentChallenge, setCurrentChallenge] = useState<number>(0);
  const [completedChallenges, setCompletedChallenges] = useState<number[]>(() =>
    loadLocalProgress().completedChallenges.filter(
      (idx) => idx >= 0 && idx < challenges.length
    )
  );
  const [syncStatus, setSyncStatus] = useState<string>("Saved locally in browser");
  const [isRunning, setIsRunning] = useState<boolean>(false);

  useEffect(() => {
    const saved = loadLocalProgress();
    const validCompleted = saved.completedChallenges.filter(
      (idx) => idx >= 0 && idx < challenges.length
    );
    setCompletedChallenges(validCompleted);
    setPoints(saved.points);
    getPlayerName();
  }, [setPoints]);

  const challenge = challenges[currentChallenge];
  const code = codeByChallenge[currentChallenge] ?? challenge.starterCode;
  const progress = (completedChallenges.length / challenges.length) * 100;

  const updateCurrentCode = (nextCode: string) => {
    setCodeByChallenge((prev) => {
      const updated = { ...prev, [currentChallenge]: nextCode };
      saveCodeMap(updated);
      return updated;
    });
  };

  const saveProgress = async (nextPoints: number, nextCompletedChallenges: number[]) => {
    const progressData = {
      points: nextPoints,
      completedChallenges: nextCompletedChallenges,
    };

    saveLocalProgress(progressData);
    const result = await syncProgress(progressData);
    if (!result.offline) {
      setSyncStatus("Synced to leaderboard");
    } else if (result.localOnly) {
      setSyncStatus("Saved locally in browser");
    } else {
      setSyncStatus("Saved locally (backend offline)");
    }
  };

  const runCode = async () => {
    if (isRunning) return;
    setIsRunning(true);

    try {
      const results: string[] = [];
      let allPassed = true;

      challenge.testCases.forEach((test, index) => {
        const logs: string[] = [];
        let testError: string | null = null;
        const sandboxConsole = {
          ...console,
          log: (...args: unknown[]) => logs.push(args.map(formatLogArg).join(" ")),
        };

        const blockedBrowserFn = (name: string, hint?: string) => () => {
          throw new Error(hint ?? `${name}() is disabled in the playground.`);
        };

        try {
          const createRunner = new Function(
            "console",
            "print",
            "alert",
            "confirm",
            "prompt",
            "open",
            "close",
            `return function () { "use strict";\n${code}\n${test.input}\n};`
          );
          const runner = createRunner(
            sandboxConsole,
            blockedBrowserFn(
              "print",
              "Use console.log(...) instead of print(...) in JavaScript."
            ),
            blockedBrowserFn(
              "alert",
              "Use console.log(...) instead of alert(...) in the playground."
            ),
            blockedBrowserFn("confirm"),
            blockedBrowserFn("prompt"),
            blockedBrowserFn("open"),
            blockedBrowserFn("close")
          );
          runner();
        } catch (error: unknown) {
          testError = error instanceof Error ? error.message : String(error);
          allPassed = false;
        }

        if (testError !== null) {
          results.push(`Test ${index + 1} failed: Error: ${testError}`);
          return;
        }

        const actual = logs.join("\n").trim();

        if (actual === test.expected) {
          results.push(`Test ${index + 1} passed`);
        } else {
          results.push(
            `Test ${index + 1} failed: expected "${test.expected}", got "${actual}"`
          );
          allPassed = false;
        }
      });

      if (allPassed && !completedChallenges.includes(currentChallenge)) {
        const nextCompletedChallenges = [...completedChallenges, currentChallenge];
        const nextPoints = points + 10;

        setCompletedChallenges(nextCompletedChallenges);
        setPoints(nextPoints);
        await saveProgress(nextPoints, nextCompletedChallenges);
        results.push("Challenge complete. +10 points added to the leaderboard.");
      } else if (allPassed) {
        results.push("Challenge already completed. Your leaderboard score is unchanged.");
      }

      setOutput(results.join("\n"));
    } finally {
      setIsRunning(false);
    }
  };

  const resetCurrentCode = () => {
    updateCurrentCode(challenge.starterCode);
    setOutput("");
  };

  const resetProgress = async () => {
    if (window.confirm("Reset all progress?")) {
      const nextCompletedChallenges: number[] = [];
      clearSavedCodeMap();
      const resetMap: Record<number, string> = {};
      challenges.forEach((item, index) => {
        resetMap[index] = item.starterCode;
      });
      setCodeByChallenge(resetMap);
      setCompletedChallenges(nextCompletedChallenges);
      setPoints(0);
      setCurrentChallenge(0);
      setOutput("Progress reset.");
      await saveProgress(0, nextCompletedChallenges);
    }
  };

  return (
    <div className="container playground-page">
      <section className="dashboard">
        <div className="stats-grid">
          <div className="stat-card points">
            <div className="stat-icon">★</div>
            <div className="stat-content">
              <h3>Points</h3>
              <p>{points}</p>
            </div>
          </div>

          <div className="stat-card badge">
            <div className="stat-icon">◎</div>
            <div className="stat-content">
              <h3>Badge</h3>
              <p>{getBadge(points)}</p>
            </div>
          </div>

          <div className="stat-card completed">
            <div className="stat-icon">✓</div>
            <div className="stat-content">
              <h3>Completed</h3>
              <p>{completedChallenges.length} / {challenges.length}</p>
            </div>
          </div>
        </div>

        <div className="progress-section">
          <div>
            <h3>Your Progress</h3>
            <p>{syncStatus}</p>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <strong>{Math.round(progress)}% Complete</strong>
        </div>
      </section>

      <section className="challenges-section">
        <h2 className="section-title">Select a Challenge</h2>
        <div className="challenge-cards">
          {challenges.map((item, index) => (
            <button
              key={item.title}
              className={`challenge-card ${
                completedChallenges.includes(index) ? "completed-challenge" : ""
              } ${currentChallenge === index ? "active-challenge" : ""}`}
              onClick={() => {
                setCurrentChallenge(index);
                setOutput("");
              }}
              type="button"
            >
              <span className="challenge-number">{index + 1}</span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </span>
              {completedChallenges.includes(index) && <span className="completed-check">✓</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="current-challenge">
        <p className="eyebrow">Current Mission</p>
        <h2>{challenge.title}</h2>
        <p>{challenge.description}</p>
      </section>

      <section className="editor-container">
        <div className="editor-header">
          <h3>Your Code · JavaScript</h3>
          <span>
            {challenge.testCases.length}{" "}
            {challenge.testCases.length === 1 ? "test" : "tests"}
          </span>
        </div>
        <textarea
          className="editor"
          value={code}
          onChange={(event) => updateCurrentCode(event.target.value)}
          spellCheck="false"
        />
      </section>

      <div className="actions">
        <button
          className="btn btn-run"
          onClick={runCode}
          disabled={isRunning}
          type="button"
        >
          ▶ Run Tests
        </button>
        <button className="btn btn-secondary" onClick={resetCurrentCode} type="button">
          Reset Code
        </button>
        <button className="btn btn-reset" onClick={resetProgress} type="button">
          Reset Progress
        </button>
      </div>

      <section className="output-console">
        <div className="console-header">
          <h3>Output</h3>
        </div>
        <div className="console-content">
          {output ? (
            output.split("\n").map((line, index) => (
              <p key={`${index}-${line}`}>{line}</p>
            ))
          ) : (
            <p>Run tests to see output...</p>
          )}
        </div>
      </section>
    </div>
  );
}
