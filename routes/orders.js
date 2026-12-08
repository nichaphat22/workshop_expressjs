const mongoose = require("mongoose");
const router = require("express").Router();
const Product = require("../models/product.model");
const Order = require("../models/order.model");
const respond = require("../utils/respond");

router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return respond(res, 400, "id ไม่ถูกต้อง", null);
  next();
});

//get All order
router.get("/", async (req, res, next) => {
  try {
    const orders = await Order.find({ restaurant: req.restaurantId})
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
        product: o.product ? { _id: o.product._id, name: o.product.name , stock: o.product.stock} : null,
        quantity: o.quantity,
        unitPrice,
        totalPrice: unitPrice * o.quantity,
        createAt: o.createdAt,
      };
    })

    return respond(res, 200, "success", data);
  } catch (error) {
    next(error)
  }
})




module.exports = router;