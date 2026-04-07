import mongoose from "mongoose";

const schema = new mongoose.Schema({
  id: Number,
  name: String,
  // sub1: Number,
  // sub2: Number,
  // sub3: Number,
  // standard: Number
});

export default mongoose.model("student", schema);