const { ObjectId } = require("mongodb");
const ApiError = require("../api-error");

class BookService {
  constructor(client) {
    this.Book = client.db().collection("Sach");
  }

  async keyCheck(payload) {
    const { MaSach, MaNXB } = payload;
    if (!MaSach) throw new ApiError(400, "MaSach can't be empty");
    if (await this.Book.findOne({ MaSach: MaSach })) throw new ApiError(400, "MaSach already exists");

    const publisherService = new PublisherService(MongoDB.client);
    await publisherService.keyCheck(MaNXB);
  }

  extractBookData(payload) {
    const book = {
      Ten: payload.Ten,
      MaSach: payload.MaSach,
      GiaBan: payload.GiaBan,
      SoQuyen: payload.SoQuyen,
      NamXB: payload.NamXB,
      MaNXB: payload.MaNXB,
      TacGia: payload.TacGia,
    };
    //remove undefined fields
    Object.keys(book).forEach((key) => book[key] === undefined && delete book[key]);
    return book;
  }

  async create(payload) {
    const book = this.extractBookData(payload);

    const result = await this.Book.findOneAndUpdate(
      { Ten: book.Ten }, // điều kiện tìm
      { $setOnInsert: book }, // chỉ insert nếu chưa tồn tại
      { upsert: true, returnDocument: "after" },
    );

    return result;
  }

  async find(filter) {
    const cursor = await this.Contact.find(filter);
    return await cursor.toArray();
  }

  async findByName(name) {
    return await this.find({
      name: { $regex: new RegExp(new RegExp(name)), $options: "i" },
    });
  }

  async findById(id) {
    return await this.Contact.findOne({
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    });
  }

  async update(id, payload) {
    const filter = {
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    };
    const update = this.extractContactData(payload);
    const result = await this.Contact.findOneAndUpdate(filter, { $set: update }, { returnDocument: "after" });
    return result;
  }

  async delete(id) {
    const result = await this.Contact.findOneAndDelete({
      _id: ObjectId.isValid(id) ? new ObjectId(id) : null,
    });
    return result;
  }

  async findFavorite() {
    return await this.find({ favorite: true });
  }

  async deleteAll() {
    const result = await this.Contact.deleteMany({});
    return result;
  }
}

module.exports = BookService;
