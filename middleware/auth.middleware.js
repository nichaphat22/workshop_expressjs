const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const respond = require("../utils/respond");

const requireAuth = (req, res, next) => {
  try {
    req.userId = jwt.verify(req.cookies.token, process.env.JWT_SECRET).sub;
    next();
  } catch (error) {
    respond(res, 401, "กรุณาเข้าสู่ระบบ", null);
  }
};

const requireAdmin = async (req, res, next) => {
  try {
    const me = await User.findById(req.userId);
    if (me?.role !== "admin")
      return respond(res, 401, "คุณไม่มีสิทธิ์เข้าถึง", null);
    next();
  } catch (error) {
    next(error);
  }
};

const requireShop = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);

    //ต้องเป็น owner เท่านั้น
    if (!user || !["owner"].includes(user.role)){
      return respond(res, 401, "ไม่มีสิทธิ์ใช้งานส่วนของร้าน", null);
    }
    if (!user?.isApproved || !user?.restaurant) {
      return res.status(res, 401, "ไม่มีสิทธิ์ใช้งานร้าน" ,null);
    }
    req.restaurantId = user.restaurant;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireAuth, requireAdmin, requireShop };
