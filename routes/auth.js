const router = require("express").Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const Restaurant = require("../models/restaurant.model")
const respond = require("../utils/respond");
const mongoose = require("mongoose");
const createUpload = require("../middleware/upload.middleware");
const upload = createUpload("restaurants");
const fs = require("fs");

// POST register
router.post("/register", upload.single("image"), async (req, res, next) => {
  res.on("finish", () => {
    if (res.statusCode >= 400 && req.file) fs.unlink(req.file.path, () => {});
  });
  
  try {
    const { name, email, password, restaurantName, address} = req.body || {};

    const image = req.file ? `/images/restaurants/${req.file.filename}` : undefined;

    if (!name || !email || !password || !restaurantName)  {
      return respond(res, 400, "กรุณากรอกข้อมูลให้ครบถ้วน", null);
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72 || typeof restaurantName !== "string" || !restaurantName.trim()
    ) {
      return respond(res, 400, "ชื่อ อีเมล รหัสผ่าน หรือชื่อร้านไม่ถูกต้อง", null);
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return respond(res, 400, "อีเมลนี้ถูกใช้งานแล้ว", null);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // สร้าง id เพื่อให้สองฝั่งอ้างถึงกันได้
    const userId = new mongoose.Types.ObjectId();
    const restaurant = await Restaurant.create({ name: restaurantName, owner: userId, address, image});

    let user;
    try {
      user = await User.create({
      _id: userId,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      restaurant: restaurant._id,
    });
    } catch (error) {
      await restaurant.deleteOne(); // ลบร้านทิ้งเมื่อ สร้างuser ไม่สำเร็จ
      throw error;
    }
    
    respond(res, 201, "สมัครสมาชิกสำเร็จ", {
      id: user._id,
      name: user.name,
      email: user.email,
      restaurant: { id: restaurant._id, name: restaurant.name ,address: restaurant.address, image: restaurant.image },
    });
  } catch (error) {
    next(error);
  }
});

// POST login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password} = req.body || {};
    if ( !email || !password) {
      return respond(res, 400, "กรุณากรอกข้อมูลให้ครบถ้วน", null);
    }

    const user = await User.findOne({ email: email.trim().toLowerCase()});
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return respond(res, 401, "อีเมลหรือรหัสผ่านไม่ถูกต้อง", null);
    }
    if (!user.isApproved) return respond(res, 401, 'รอ Approve', null);

    const token = jwt.sign({ sub: String(user._id)}, process.env.JWT_SECRET, { expiresIn: "1h"});
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 1000,
    });
    respond(res, 200, 'success', { id: user._id, email: user.email, role: user.role });

    
  } catch (error) {
    next(error);
  }
})

module.exports = router;
