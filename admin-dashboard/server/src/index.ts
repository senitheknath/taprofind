import { createApp } from './app';

const PORT = Number(process.env.PORT || 3001);
const { app, storage, credentials } = createApp();

Promise.all([storage.ensureInitialized(), credentials.ensureInitialized()])
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[Taprofind Server] Listening on http://localhost:${PORT}`);
      console.log(`[Taprofind Server] Data directory: ${storage.paths.root}`);
    });
  })
  .catch((err) => {
    console.error('[Taprofind Server] Failed to initialize data folder:', err);
    process.exit(1);
  });
