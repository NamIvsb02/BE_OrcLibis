const { ObjectId } = require("mongodb");
const MongoDB = require("../utils/mongodb.util");
const BookService = require("../services/book.service");

class BorrowService {
  constructor(client) {
    this.Borrow = client.db().collection("TheoDoiMuonSach");
  }

  extractBorrowData(payload) {
    const Borrow = {
      MaDocGia: ObjectId.isValid(payload.MaDocGia) ? new ObjectId(payload.MaDocGia) : null,
      MaSach: ObjectId.isValid(payload.MaSach) ? new ObjectId(payload.MaSach) : null,
      NgayMuon: payload.NgayMuon ? new Date(payload.NgayMuon) : undefined,
      NgayTra: payload.NgayTra ? new Date(payload.NgayTra) : undefined,
      TrangThai: payload.TrangThai,
    };

    Object.keys(Borrow).forEach((key) => Borrow[key] === undefined && delete Borrow[key]);
    return Borrow;
  }

  async create(payload) {
    const borrowData = this.extractBorrowData(payload);

    borrowData.TrangThai = "Chờ duyệt";

    const result = await this.Borrow.insertOne(borrowData);

    return await this.findById(result.insertedId);
  }

  async find(filter) {
    const cursor = await this.Borrow.aggregate([
      // 1. Lọc dữ liệu theo điều kiện đầu vào
      {
        $match: filter,
      },

      // --- Lấy thông tin Độc Giả ---
      {
        $lookup: {
          from: "DocGia", // Tên collection Độc giả trong DB
          localField: "MaDocGia", // Khóa ngoại trong TheoDoiMuonSach
          foreignField: "_id", // Khóa chính bên doc_gia
          as: "docgia_info", // Tên field chứa kết quả
        },
      },
      {
        $unwind: {
          path: "$docgia_info",
          preserveNullAndEmptyArrays: true,
        },
      },

      // --- Lấy thông tin Sách ---
      {
        $lookup: {
          from: "Sach", // Tên collection Sách trong DB
          localField: "MaSach",
          foreignField: "_id",
          as: "sach_info",
        },
      },
      {
        $unwind: {
          path: "$sach_info",
          preserveNullAndEmptyArrays: true,
        },
      },
    ]);

    return await cursor.toArray();
  }

  async findById(id) {
    const bb = await this.find({
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    });
    return bb[0] || null;
  }

  async update(id, payload) {
    const filter = {
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    };

    const update = this.extractBorrowData(payload);

    const result = await this.Borrow.findOneAndUpdate(filter, { $set: update }, { returnDocument: "after" });

    const updatedBorrow = result.value;
    if (!updatedBorrow) return null;

    const bookService = new BookService(MongoDB.client);

    if (payload.TrangThai === "Đang mượn") {
      await bookService.reserveBook(updatedBorrow.MaSach);
    }

    if (payload.TrangThai === "Đã trả") {
      await bookService.returnBook(updatedBorrow.MaSach);
    }

    const finalResult = await this.find({ _id: updatedBorrow._id });
    return finalResult[0] || null;
  }

  async delete(id) {
    const result = await this.Borrow.findOneAndDelete({
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    });
    if (result) {
      const bookService = new BookService(MongoDB.client);
      const book = await bookService.returnBook(result.MaSach);
    }
    return result;
  }

  async deleteAll() {
    const result = await this.Borrow.deleteMany({});
    return result;
  }

  async findOverdue() {
    const today = new Date();

    return await this.Borrow.find({
      NgayTra: { $lt: today },
      TrangThai: "Đang mượn",
    }).toArray();
  }
}

module.exports = BorrowService;
