import dns from 'dns';
import os from 'os';
import mongoose from 'mongoose';
import { Server as IOServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import app from './app';
import config from './config';
import { seedChurchAdmin, seedSuperAdmin } from './DB/seedAdmin';
import { seedApiCatalog } from './DB/seedApiCatalog';
import { seedDefaultChurchAndMigrate } from './DB/seedDefaultChurchAndMigrate';
import { socketHelper } from './helpers/socketHelper';
import { emailHelper } from './helpers/emailHelper';
import { startSundayServiceCron } from './app/cron/sundayServiceCron';
import { startEventReminderCron } from './app/cron/eventReminderCron';
import { startDevotionalCron } from './app/cron/devotionalCron';
import { startYoutubeSermonSyncCron } from './app/cron/youtubeSermonSyncCron';
import { User } from './app/modules/user/user.model';

// Set DNS resolution order to prefer IPv4 to avoid ECONNREFUSED/querySrv errors with MongoDB Atlas
dns.setDefaultResultOrder('ipv4first');

//uncaught exception
process.on('uncaughtException', () => {
  process.exit(1);
});

let server: HttpServer | null = null;
async function main() {
  try {
    await mongoose.connect(config.database_url as string, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    console.log('Database connected successfully');

    //Seed Super Admin after database connection is successful
    await seedSuperAdmin();

    //Seed Default Church (PIWC Stoneyburn) & Backfill Legacy Data
    await seedDefaultChurchAndMigrate();

    //Seed the church admin from .env (needs the church to exist)
    await seedChurchAdmin();

    //Seed API Catalog for automation & integrations
    await seedApiCatalog();

    // Sync User indexes to ensure 'sparse: true' is applied to existing MongoDB collections
    await User.syncIndexes();

    // Start background jobs
    startSundayServiceCron();
    startEventReminderCron();
    startDevotionalCron();
    // Logs whether password reset / sign-up codes can be emailed.
    void emailHelper.checkEmailLogin();
    startYoutubeSermonSyncCron();

    const port =
      typeof config.port === 'number' ? config.port : Number(config.port);
    const host = '0.0.0.0';

    const networkInterfaces = os.networkInterfaces();
    let lanIp = 'localhost';
    for (const name of Object.keys(networkInterfaces)) {
      for (const net of networkInterfaces[name] || []) {
        if (net.family === 'IPv4' && !net.internal) {
          lanIp = net.address;
          break;
        }
      }
    }

    server = app.listen(port, host, () => {
      console.log(`Server is running at:`);
      console.log(`  - Local:   http://localhost:${port}`);
      console.log(`  - Network: http://${lanIp}:${port}`);
    });

    //socket
    const io = new IOServer(server as HttpServer, {
      pingTimeout: 60000,
      cors: {
        origin: config.cors_origin,
      },
    });
    socketHelper.socket(io);
    // @ts-expect-error: attach io to global
    global.io = io;
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }

  //handle unhandleRejection
  process.on('unhandledRejection', () => {
    if (server) {
      server.close(() => {
        process.exit(1);
      });
    } else {
      process.exit(1);
    }
  });
}

main();

//SIGTERM
process.on('SIGTERM', () => {
  if (server) {
    server.close();
  }
});
