function createHealthService(database) {
  return {
    async readiness() {
      try {
        await database.authenticate();
        return {
          status: "ready",
          database: "up",
          process_memory_mib: {
            rss: Math.ceil(process.memoryUsage().rss / 1048576),
            peak_rss: Math.ceil(process.resourceUsage().maxRSS / 1024),
          },
        };
      } catch {
        return { status: "unavailable", database: "down" };
      }
    },
  };
}
module.exports = { createHealthService };
