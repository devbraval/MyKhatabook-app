import 'dotenv/config';

import app from './app.js';
import { connectDatabase } from './config/db.js';

const port = Number(process.env.PORT) || 8080;

async function startServer() {
  await connectDatabase();
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server is running on port ${port}`);
  });
}

startServer();
