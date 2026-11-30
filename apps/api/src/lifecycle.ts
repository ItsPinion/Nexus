type ShutdownDependencies = {
  closeServer: () => Promise<void>;
  closeDatabase: () => Promise<void>;
  log?: (message: string) => void;
};

export function createShutdownHandler({
  closeServer,
  closeDatabase,
  log = console.info,
}: ShutdownDependencies) {
  let shutdownPromise: Promise<void> | undefined;

  return (signal: string): Promise<void> => {
    if (!shutdownPromise) {
      shutdownPromise = (async () => {
        log(`Received ${signal}; shutting down Nexus API.`);
        await closeServer();
        await closeDatabase();
        log("Nexus API shutdown complete.");
      })();
    }

    return shutdownPromise;
  };
}
