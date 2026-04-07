import ExcelJS from "exceljs";
import { faker } from "@faker-js/faker";
import redis from "../config/redis.js";

import Student from "../models/student.model.js";
import Standard1 from "../models/standard1.model.js";
import Standard2 from "../models/standard2.model.js";
import Standard3 from "../models/standard3.model.js";

export const tenLackData = async (req, resp) => {
    try {
        resp.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        resp.setHeader(
            "Content-Disposition",
            "attachment; filename=sample_10_lakh.xlsx"
        );

        const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
            stream: resp
        });

        const sheet = workbook.addWorksheet("ten lakh data");

        sheet.columns = [
            { header: "id", key: "id", width: 10 },
            { header: "name", key: "name", width: 25 },
            { header: "sub1", key: "sub1", width: 10 },
            { header: "sub2", key: "sub2", width: 10 },
            { header: "sub3", key: "sub3", width: 10 },
            { header: "standard", key: "standard", width: 10 }
        ];

        for (let i = 1; i <= 1000000; i++) {
            sheet.addRow({
                id: i,
                name: faker.person.fullName(),
                sub1: Math.floor(Math.random() * 100),
                sub2: Math.floor(Math.random() * 100),
                sub3: Math.floor(Math.random() * 100),
                standard: Math.floor(Math.random() * 3) + 1
            }).commit(); // 🔹 IMPORTANT: commit row immediately
        }

        await workbook.commit(); // 🔹 finish workbook
    } catch (error) {
        console.log("tenLackData", error);
        resp.status(500).json({
            message: "Error generating 10 lakh excel",
            error
        });
    }
};

const BATCH_SIZE = 5000;

export const importTenLakh = async (req, resp) => {
    try {
        const cacheKey = `tenLakhData`; // unique key to store/retrieve data in Redis.
        const cached = await redis.get(cacheKey); // we check if the data is already in Redis.
        const dbCount = await Student.countDocuments();  //count how many documents are in the Student collection.


        if (cached && dbCount > 0) {
            return resp.status(200).json({
                message: "Data already imported",
                source: "redis",
                ...JSON.parse(cached)
            });
        }

        // Clear collections
        await Student.deleteMany({});
        await Standard1.deleteMany({});
        await Standard2.deleteMany({});
        await Standard3.deleteMany({});

        const BATCH_SIZE = 5000;
        // Empty arrays to temporarily store rows before inserting into DB.  performance optimize
        let studentBatch = [],
            std1Batch = [],
            std2Batch = [],
            std3Batch = [];

        // We are creating 10 lack students using a loop
        for (let i = 1; i <= 1000000; i++) {
            const student = {
                id: i, //unique ID from 1 to 1,000,000
                name: faker.person.fullName(),
                sub1: Math.floor(Math.random() * 100),
                sub2: Math.floor(Math.random() * 100),
                sub3: Math.floor(Math.random() * 100),
                standard: Math.floor(Math.random() * 3) + 1
            };

            //   Adds the generated student to the student batch array. 
            studentBatch.push(student);
            const marks = { studentId: i, sub1: student.sub1, sub2: student.sub2, sub3: student.sub3 };
            if (student.standard === 1) std1Batch.push(marks);
            else if (student.standard === 2) std2Batch.push(marks);
            else std3Batch.push(marks);

            // After the loop ends, some batches may be less than 5000.
            // This ensures all remaining students are inserted.

            if (studentBatch.length === BATCH_SIZE) {
                await Student.insertMany(studentBatch, { ordered: false });
                studentBatch = [];
            }
            if (std1Batch.length === BATCH_SIZE) { await Standard1.insertMany(std1Batch, { ordered: false }); std1Batch = []; }
            if (std2Batch.length === BATCH_SIZE) { await Standard2.insertMany(std2Batch, { ordered: false }); std2Batch = []; }
            if (std3Batch.length === BATCH_SIZE) { await Standard3.insertMany(std3Batch, { ordered: false }); std3Batch = []; }
        }

        // Insert remaining
        if (studentBatch.length) await Student.insertMany(studentBatch, { ordered: false });
        if (std1Batch.length) await Standard1.insertMany(std1Batch, { ordered: false });
        if (std2Batch.length) await Standard2.insertMany(std2Batch, { ordered: false });
        if (std3Batch.length) await Standard3.insertMany(std3Batch, { ordered: false });

        // Creates an object showing how many students are in each standard.
        const result = {
            totalStudents: 1000000,
            standard1: await Standard1.countDocuments(),
            standard2: await Standard2.countDocuments(),
            standard3: await Standard3.countDocuments()
        };

        await redis.set(cacheKey, JSON.stringify(result), "EX", 3600);

        resp.json({
            message: "Data imported successfully",
            source: "database",
            ...result
        });
    } catch (error) {
        console.log(error);
        resp.status(500).json({ message: "Error importing data", error });
    }
};


// // // fatch all the student data in database . 
// export const getAllStudent = async (req, resp) => {
//     try {
//         const page = parseInt(req.query.page) || 1;
//         const limit = parseInt(req.query.limit) || 10000;

//         const cacheKey = `students:${page}:${limit}`;

//         const cached = await redis.get(cacheKey);

//         if (cached) {
//             return resp.json({
//                 source: "redis",
//                 ...JSON.parse(cached)
//             });
//         }

//         const skip = (page - 1) * limit;

//         const students = await Student.find({})
//             .skip(skip)
//             .limit(limit)
//             .lean(); //return plain JS objects (faster)

//         const total = await Student.countDocuments();

//         const result = {
//             page,
//             limit,
//             total,
//             data: students
//         };

//         // JSON.stringify object → string
//         await redis.set(cacheKey, JSON.stringify(result), "EX", 3600);

//         resp.json({
//             source: "database",
//             ...result
//         });

//     } catch (error) {
//         console.log(`getAll student error ${error}`);
//         resp.status(500).json({
//             message: "Error fetching students",
//             error
//         });
//     }
// };



// added student marks also 

export const getAllStudent = async (req, resp) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10000;

        const cacheKey = `students:${page}:${limit}`;

        // check redis
        const cached = await redis.get(cacheKey);

        if (cached) {
            return resp.json({
                source: "redis",
                ...JSON.parse(cached)
            });
        }

        const skip = (page - 1) * limit;

        // get students
        const students = await Student.find({})
            .skip(skip)
            .limit(limit)
            .lean();

        // get ids
        const ids = students.map(s => Number(s.id));

        // fetch marks from all collections
        const [std1, std2, std3] = await Promise.all([
            Standard1.find({ studentId: { $in: ids } }).lean(),
            Standard2.find({ studentId: { $in: ids } }).lean(),
            Standard3.find({ studentId: { $in: ids } }).lean()
        ]);

        // create single marks map
        const marksMap = {};

        std1.forEach(i => marksMap[Number(i.studentId)] = i);
        std2.forEach(i => marksMap[Number(i.studentId)] = i);
        std3.forEach(i => marksMap[Number(i.studentId)] = i);

        // merge marks
        const studentsWithMarks = students.map(student => ({
            ...student,
            marks: marksMap[Number(student.id)] || null
        }));

        const total = await Student.countDocuments();

        const result = {
            page,
            limit,
            total,
            data: studentsWithMarks
        };

        // store in redis
        await redis.set(cacheKey, JSON.stringify(result), "EX", 3600);

        resp.json({
            source: "database",
            ...result
        });

    } catch (error) {
        console.log(`getAll student error ${error}`);
        resp.status(500).json({
            message: "Error fetching students",
            error
        });
    }
};


// upate the student data

export const updateStudentMarks = async (req, resp) => {
    try {
        const { studentId, sub1, sub2, sub3 } = req.body;

        if (!studentId) {
            return resp.status(400).json({
                message: "studentId required"
            });
        }

        // update in all collections (only one will match)
        await Promise.all([
            Standard1.updateOne(
                { studentId },
                { $set: { sub1, sub2, sub3 } }
            ),
            Standard2.updateOne(
                { studentId },
                { $set: { sub1, sub2, sub3 } }
            ),
            Standard3.updateOne(
                { studentId },
                { $set: { sub1, sub2, sub3 } }
            )
        ]);

        // delete all students cache
        const keys = await redis.keys("students:*");

        if (keys.length > 0) {
            await redis.del(keys);
        }

        resp.json({
            message: "Student marks updated & Redis cache cleared",
            studentId
        });

    } catch (error) {
        console.log("updateStudentMarks error", error);
        resp.status(500).json({
            message: "Error updating student marks",
            error
        });
    }
};