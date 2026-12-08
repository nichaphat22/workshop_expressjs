const mongoose = require('mongoose');
const { Schema } = mongoose;

const restaurantSchema = new Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true },
  name: { type: String},
  address: { type: String},
  image: { type: String},
}, { timestamps: true});

module.exports = mongoose.model('restaurants', restaurantSchema);