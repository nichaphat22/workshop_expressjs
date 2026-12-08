var express = require("express");
var router = express.Router();
const mongoose = require("mongoose");
const User = require("../models/user.model");
const respond = require("../utils/respond");
const { requireAuth, requireAdmin } = require("../middleware/auth.middleware");

// PUT
router.put("/:id/approve", requireAuth, async (req, res, next) => {
  try {
    await requireAdmin(req, res, async () => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(req.params.id)) {
        return respond(res, 400, "id ไม่ถูกต้อง", null);
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { isApproved: true },
        { new: true },
      ).select("-passwordHash"); //ไม่ส่งรหัสผ่านกลับ

      if (!user) return respond(res, 400, "ไม่พบผู้ใช้งาน", null);

      return respond(res, 200, "อนุมัติผู้ใช้งานสำเร็จ", user);
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
