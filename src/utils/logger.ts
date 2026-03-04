export const logger = {
  info: (...args: unknown[]) => console.error("[KFS INFO]", ...args),
  warn: (...args: unknown[]) => console.error("[KFS WARN]", ...args),
  error: (...args: unknown[]) => console.error("[KFS ERROR]", ...args),
  debug: (...args: unknown[]) => {
    if (process.env.KFS_DEBUG === "true") {
      console.error("[KFS DEBUG]", ...args);
    }
  },
};
