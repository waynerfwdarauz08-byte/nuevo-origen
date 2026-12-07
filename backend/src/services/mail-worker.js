function startMailWorker(service) {
  let running,
    stopped = false;
  function tick() {
    if (running || stopped) return;
    running = service
      .processOne()
      .catch(() => {
        // Deliberately omit SMTP exceptions, recipient addresses and message bodies.
        console.error(
          "Correo: no se completó el procesamiento local; se reintentará.",
        );
      })
      .finally(() => {
        running = null;
      });
  }
  const timer = setInterval(tick, 10000);
  timer.unref();
  return async () => {
    stopped = true;
    clearInterval(timer);
    if (running) await running;
  };
}
module.exports = { startMailWorker };
