const app = require("./app");
const config = require("./app/config");
const MongoDB = require("./app/utils/mongodb.util");
const cron = require("node-cron");
const autoLockOverdueReaders = require("./app/utils/autoLock.util");

async function startServer() {
  const PORT = config.app.port;
  try {
    await MongoDB.connect(config.db.uri);
    console.log("Connected to the database!");

    cron.schedule("* * * * *", async () => {
      await autoLockOverdueReaders();
    });

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}.`);
    });
  } catch (error) {
    console.log("Cannot connect to the database!", error);
    process.exit();
  }
}

startServer();
