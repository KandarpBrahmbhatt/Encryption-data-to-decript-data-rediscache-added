import exprees from "express";
import { getAlltenkExcle, importTenKExcle, tenkexcel } from "../controller/student.controller.js";
import upload from "../middalware/multer.middaleware.js";
import { getAllStudent, importTenLakh, tenLackData, updateStudentMarks } from "../controller/tenLackexceldata.controller.js";

const studentRoutes = exprees.Router();       

studentRoutes.get("/tenk",tenkexcel)
studentRoutes.post("/import-tenk", upload.single("file"),importTenKExcle) 
studentRoutes.get("/getAlltenkExcle",getAlltenkExcle)

studentRoutes.get("/tenLackData", upload.single("file"),tenLackData)  
studentRoutes.post("/importTenLakh", upload.single("file"),importTenLakh) 
studentRoutes.get("/getAllStudent", getAllStudent) 
studentRoutes.put("/update-student-marks", updateStudentMarks);
export default studentRoutes;