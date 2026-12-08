// multer setup
const fs = require("fs");
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const createUpload = (folder) => {
  const dir = path.join(__dirname, "..", "public", "images", folder);
  fs.mkdirSync(dir, {recursive: true}); //สร้างโฟล์เด้อ

  const storage = multer.diskStorage({
    destination: function (req, file, cb){
      cb(null, dir);
    },
    filename: function (req, file, cb){
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, new Date().getTime() + "-" + crypto.randomUUID() + ext);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024}, 
    fileFilter: function (req, file, cb) {
      const okExt = /\.(jpe?g|png|webp)$/i.test(file.originalname);
      const okType = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
      if (okExt && okType) return cb(null, true);
      cb(new Error("รองรับเฉพาะ jpg, png, webp"));
    },
  });
};

module.exports = createUpload;




// const crypto = require('crypto');

// const storage = multer.disStorage({
//   destination: function (req, file, cb) {
//     cb(null, './public/images')
//   },
//   filename: function (req, file, cb) {
//     cb(null, new Date().getTime() + "-" + file.originalname)
//   }
// })

// const upload = multer({ storage: storage})

// module.exports = upload; 



