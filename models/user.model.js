const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true},
  email: { type: String, required: true},
  passwordHash: { type: String, required: true},
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "restaurants", default: null },
  role: {type: String, enum: ['owner', 'admin'], default: 'owner'},
  isApproved: { type: Boolean, default: false},
}, { timestamps: true});

module.exports = mongoose.model('users', userSchema);