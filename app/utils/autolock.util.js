const BorrowService = require("../services/borrow.service");
const ReaderService = require("../services/reader.service");
const MongoDB = require("../utils/mongodb.util");

async function autoLockOverdueReaders() {
  try {
    const borrowService = new BorrowService(MongoDB.client);
    const readerService = new ReaderService(MongoDB.client);

    // 1️⃣ Lấy danh sách phiếu quá hạn
    const overdueList = await borrowService.findOverdue();

    if (overdueList.length === 0) {
      console.log("AutoLock: No overdue records.");
      return;
    }

    const today = new Date();

    // 2️⃣ Cập nhật trạng thái phiếu thành "Quá hạn"
    await borrowService.Borrow.updateMany(
      {
        NgayTra: { $lt: today },
        TrangThai: "Đang mượn",
      },
      { $set: { TrangThai: "Quá hạn" } },
    );

    // 3️⃣ Lấy danh sách độc giả duy nhất
    const uniqueReaders = [...new Set(overdueList.map((r) => r.MaDocGia.toString()))];

    // 4️⃣ Khóa từng độc giả
    for (const id of uniqueReaders) {
      await readerService.lock(id);
    }

    console.log(`AutoLock: ${uniqueReaders.length} reader(s) locked.`);
  } catch (error) {
    console.error("AutoLock error:", error);
  }
}

function startAutoLock() {
  console.log("AutoLock scheduler started (runs every 1 minute)");

  autoLockOverdueReaders();

  setInterval(() => {
    autoLockOverdueReaders();
  }, 60 * 1000);
}

module.exports = startAutoLock;
