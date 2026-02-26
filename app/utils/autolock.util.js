const BorrowService = require("../services/borrow.service");
const ReaderService = require("../services/reader.service");
const MongoDB = require("../utils/mongodb.util");

async function autoLockOverdueReaders() {
  try {
    const borrowService = new BorrowService(MongoDB.client);
    const readerService = new ReaderService(MongoDB.client);

    const overdueList = await borrowService.checkOverdue();

    // tránh lock trùng nhiều lần
    const uniqueReaders = [...new Set(overdueList.map((r) => r.MaDocGia))];

    for (const ma of uniqueReaders) {
      await readerService.update(ma, {
        TrangThaiThe: "locked",
      });
    }

    console.log(`AutoLock: ${uniqueReaders.length} reader(s) locked.`);
  } catch (error) {
    console.error("AutoLock error:", error);
  }
}

module.exports = autoLockOverdueReaders;
