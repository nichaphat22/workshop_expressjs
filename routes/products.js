const mongoose = require("mongoose");
const router = require("express").Router();
const Product = require("../models/product.model");
const Order = require("../models/order.model");
const respond = require("../utils/respond");
const createUpload = require("../middleware/upload.middleware");
const upload = createUpload("products");
const fs = require("fs");
const path = require("path");

router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id))
    return respond(res, 400, "id ไม่ถูกต้อง", null);
  next();
});

// GET all products
router.get("/", async (req, res, next) => {
  try {
    const products = await Product.find({ restaurant: req.restaurantId });
    respond(res, 200, "success", products);
  } catch (error) {
    next(error);
  }
});

// GET id
router.get("/:id", async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      restaurant: req.restaurantId,
    });

    if (!product) {
      return respond(res, 400, "ไม่พบรายการ", null);
    }
    respond(res, 200, "success", product);
  } catch (error) {
    next(error);
  }
});

// POST create product
router.post("/", upload.single("image"), async (req, res, next) => {
  res.on("finish", () => {
    if (res.statusCode >= 400 && req.file) fs.unlink(req.file.path, () => {});
  });

  try {
    const { name, price, stock } = req.body || {};

    const image = req.file ? `images/products/${req.file.filename}` : undefined;

    // if (!name || !price || !stock) {
    //   return respond(res, 400, "กรุณากรอกข้อมูลให้ครบถ้วน", null);
    // }

    if (!name || [price, stock].some((v) => v === undefined || v === "")) {
      return respond(res, 400, "กรุณากรอกข้อมูลให้ครบถ้วน", null);
    }

    const product = await Product.create({
      name,
      price,
      stock,
      image,
      restaurant: req.restaurantId,
    });

    respond(res, 201, "success", product);
  } catch (error) {
    next(error);
  }
});

// PUT update product
router.put("/:id", upload.single("image"), async (req, res, next) => {
  res.on("finish", () => {
    if (res.statusCode >= 400 && req.file) fs.unlink(req.file.path, () => {});
  });

  try {
    //เชคสินค้าเดิมว่ามีรูปเก่าไหม
    const old = await Product.findOne({
      _id: req.params.id,
      restaurant: req.restaurantId,
    }).select("image");
    if (!old) return respond(res, 400, "ไม่พบรายการ", null)

    const { name, price, stock } = req.body || {};
    const has = (v) => v !== undefined && String(v).trim() !== "";
    const data = {};
    if (has(name)) data.name = String(name).trim();
    if (has(price)) data.price = Number(price);
    if (has(stock)) data.stock = Number(stock);

    if (req.file) data.image = `images/products/${req.file.filename}`;

    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.restaurantId },
      data,
      { returnDocument: "after", runValidators: true },
    );

    if (!product) {
      return respond(res, 400, "ไม่พบรายการ", null);
    }

    //ลบรูปเก่า
    if (req.file && old.image) {
      fs.unlink(path.join(process.cwd(), "public", old.image), () => {});
    }
    return respond(res, 200, "success", product);
  } catch (error) {
    next(error);
  }
});

// DELETE delete product
router.delete("/:id", async (req, res, next) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      restaurant: req.restaurantId,
    });

    if (!product) {
      return respond(res, 404, "ไม่พบรายการ", null);
    }

    //delete file image
    if (product.image) {
      const imagePath = path.join(process.cwd(), "public", product.image);

      // console.log("image path:", imagePath);

      try {
        await fs.promises.unlink(imagePath);
        console.log("Delete image success");
      } catch (error) {
        console.error("Delete image error:", error);
      }
    }

    return respond(res, 200, "ลบรายการสำเร็จ", product);
  } catch (error) {
    next(error);
  }
});

// GET orders by product id
router.get("/:id/orders", async (req, res, next) => {
  try {
    //เชคสินค้าเป็นของร้านไหม
    const product = await Product.findOne({
      _id: req.params.id,
      restaurant: req.restaurantId,
    }).select("_id");
    if (!product) return respond(res, 400, "ไม่พบรายการนี้", null);

    const orders = await Order.find({
      product: req.params.id,
      restaurant: req.restaurantId,
    })
      .sort({ createAt: -1 })
      .populate("product", "name price stock")
      .populate("restaurant", "name")
      .lean();

    const data = orders.map((o) => {
      const unitPrice = o.product?.price ?? 0;
      return {
        _id: o._id,
        restaurantName: o.restaurant?.name,
        tableNo: o.tableNo,
        product: o.product
          ? { _id: o.product._id, name: o.product.name, stock: o.product.stock }
          : null,
        quantity: o.quantity,
        unitPrice,
        totalPrice: unitPrice * o.quantity,
        createdAt: o.createdAt,
      };
    });

    respond(res, 200, "success", data);
  } catch (error) {
    next(error);
  }
});

// POST create order id
router.post("/:id/orders", async (req, res, next) => {
  try {
    const { quantity: rawQuantity, tableNo } = req.body || {};
    const quantity = Number(rawQuantity);

    //เช็คจำนวนที่สั่ง เป็นจำนวนเต็มมากกว่า 1
    if (!Number.isInteger(quantity) || quantity < 1) {
      return respond(res, 400, "จำนวนไม่ถูกต้อง", null);
    }

    // เช็ค stock และ หัก stock
    // เงื่อนไข stock: { $gte: quantity } คือ "stock ต้องมากกว่าหรือเท่ากับที่สั่ง"
    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        restaurant: req.restaurantId,
        stock: { $gte: quantity },
      },
      { $inc: { stock: -quantity } }, // ลด stock ลงตามจำนวนที่สั่ง
      { returnDocument: "after" },
    );

    if (!product) {
      return respond(res, 400, "ไม่พบสินค้า หรือสินค้าไม่เพียงพอ", null);
    }

    const order = await Order.create({
      restaurant: req.restaurantId,
      product: product._id,
      quantity,
      tableNo,
    });
    return respond(res, 201, "success", order);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
