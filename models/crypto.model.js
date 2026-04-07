import mongoose from "mongoose";

const cryptoSchema = new mongoose.Schema({
  encrypted: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Crypto = mongoose.model("Crypto", cryptoSchema);

export default Crypto;