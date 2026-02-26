const { ObjectId } = require("mongodb");

class BorrowService {
  constructor(client) {
    this.BookBorrow = client.db().collection("TheoDoiMuonSach");
  }

  extractTBookBorrowData(payload) {
    const bookBorrow = {
      MaDocGia: payload.MaDocGia,
      MaSach: payload.MaSach,
      NgayMuon: payload.NgayMuon ? new Date(payload.NgayMuon) : undefined,
      NgayTra: payload.NgayTra ? new Date(payload.NgayTra) : undefined,
      TrangThai: payload.TrangThai,
    };

    Object.keys(bookBorrow).forEach((key) => bookBorrow[key] === undefined && delete bookBorrow[key]);
    return bookBorrow;
  }

  async create(payload) {
    const bookBorrow = this.extractTBookBorrowData(payload);
    const result = await this.BookBorrow.findOneAndUpdate(
      bookBorrow,
      { $setOnInsert: { ...bookBorrow, TrangThai: "Đang mượn", NgayMuon: new Date() } },
      {
        returnDocument: "after",
        upsert: true,
      },
    );
    return result;
  }

  async find(filter) {
    const cursor = await this.BookBorrow.find(filter);
    return await cursor.toArray();
  }

  async findByMaDocGia(ma) {
    return await this.find({
      MaDocGia: ma,
    });
  }

  async findById(id) {
    if (!ObjectId.isValid(id)) return null;
    return await this.BookBorrow.findOne({
      _id: new ObjectId(id),
    });
  }

  async update(id, payload) {
    const filter = {
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    };
    const update = extractBookBorrowData(payload);
    const result = await this.BookBorrow.findOneAndUpdate(filter, { $set: update }, { returnDocument: "after" });
    return result;
  }

  async delete(id) {
    const result = await this.BookBorrow.findOneAndDelete({
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    });
    return result;
  }

  async deleteAll() {
    const result = await this.BookBorrow.deleteMany({});
    return result;
  }

  async checkOverdue() {
    const today = new Date();

    const overdueRecords = await this.BookBorrow.find({
      NgayTra: { $lt: today },
      TrangThai: "Đang mượn",
    }).toArray();

    return overdueRecords;
  }
}

module.exports = BorrowService;
