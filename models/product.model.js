const mongoose = require('mongoose');
const { Schema } = mongoose;

const productSchema = new Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'restaurants', required: true },
  name: { type: String, required: true},
  price: { type: Number, required: true},
  stock: { type: Number, required: true},
  image: { type: String},
}, { timestamps: true});

module.exports = mongoose.model('products', productSchema);