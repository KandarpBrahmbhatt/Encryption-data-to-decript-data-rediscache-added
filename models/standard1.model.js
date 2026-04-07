import mongoose from "mongoose";

const schema = new mongoose.Schema({
  studentId: Number,
  //  studentId: {
  //   type: mongoose.Schema.Types.ObjectId,
  //   ref: "student" 
  //   },
  sub1: Number,
  sub2: Number,
  sub3: Number,
  // standard: Number,

});

export default mongoose.model("standard1", schema);