import ExcelJS from "exceljs";
import { faker } from "@faker-js/faker";

import Student from "../models/student.model.js";
import Standard1 from "../models/standard1.model.js";
import Standard2 from "../models/standard2.model.js";
import Standard3 from "../models/standard3.model.js";
import redis from "../config/redis.js";


export const tenkexcel = async (req, resp) => {
    try {
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('sampale Data');

        sheet.columns = [
            { header: "id", key: "id", width: 10 },  //width column size  We use key in ExcelJS to map data to the correct column when adding rows.
            { header: "name", key: "name", width: 25 },
            { header: "sub1", key: "sub1", width: 10 },
            { header: "sub2", key: "sub2", width: 10 },
            { header: "sub3", key: "sub3", width: 10 },
            { header: "standard", key: "standard", width: 10 }
        ];
        // generate 10k rows
        for (let i = 1; i <= 10000; i++) {
            sheet.addRow({
                id: i,
                name: faker.person.fullName(),
                sub1: Math.floor(Math.random() * 100), //0-99
                sub2: Math.floor(Math.random() * 100),
                sub3: Math.floor(Math.random() * 100),
                standard: Math.floor(Math.random() * 3) + 1
            });
        }


        //  tell browser this is Excel file
        resp.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        resp.setHeader(
            "Content-Disposition",
            "attachment; filename=sample_10k.xlsx"
        );

        await workbook.xlsx.write(resp); // Write Excel file into response server->broser
        resp.end();
    } catch (error) {
        console.log(error);
        resp.status(500).json({
            message: "Error generating excel", error
        });
    }
}


export const importTenKExcle = async (req, resp) => {
    try {
        if (!req.file) {
            return resp.status(400).json({ message: "Excel file is required" })
        }

        // Redis key based on file name to store/retrieve cached data
        const cacheKey = `excel:${req.file.originalname}`; // Create Redis key based on file name

        // check redis first 
        const cached = await redis.get(cacheKey); // Check if data exists in Redis

        const dbCount = await Student.countDocuments();

        // return from redis only if cache exists AND DB already has data
        if (cached && dbCount > 0) {
            return resp.status(200).json({
                message: "Data already imported",
                source: "redis",
                ...JSON.parse(cached)
            });
        }
        // if(cached){
        //     return resp.status(200).json({message: "Data alreday imported from redis cache",data:JSON.parse(cached)});
        // }
        const workbook = new ExcelJS.Workbook();
        // await workbook.xlsx.load(req.file.buffer); // Load uploaded file buffer into workbook
        await workbook.xlsx.readFile(req.file.path);
        const sheet = workbook.getWorksheet("sampale Data") || workbook.worksheets[0]; // Get first sheet

        if (!sheet) {
            return resp.status(400).json({ message: "work sheet not found " })
        }

        const students = []
        const std1 = []
        const std2 = []
        const std3 = []

        sheet.eachRow({ includeEmpty: false }, (row, index) => {
            if (index === 1) return;

            const id = Number(row.getCell(1).value);
            const name = row.getCell(2).value;
            const sub1 = Number(row.getCell(3).value);
            const sub2 = Number(row.getCell(4).value);
            const sub3 = Number(row.getCell(5).value);
            const standard = Number(row.getCell(6).value);

            students.push({
                id,
                name,
                sub1,
                sub2,
                sub3,
                standard
            });

            const marks = {
                studentId: id,
                sub1,
                sub2,
                sub3
            };

            if (standard === 1) std1.push(marks);
            else if (standard === 2) std2.push(marks);
            else if (standard === 3) std3.push(marks);
        });


        // clear collections
        await Student.deleteMany({});
        await Standard1.deleteMany({});
        await Standard2.deleteMany({});
        await Standard3.deleteMany({});

        // insert bulk
        if (students.length)
            await Student.insertMany(students, { ordered: false });

        if (std1.length)
            await Standard1.insertMany(std1, { ordered: false });

        if (std2.length)
            await Standard2.insertMany(std2, { ordered: false });

        if (std3.length)
            await Standard3.insertMany(std3, { ordered: false });


        const result = {
            totalStudents: students.length,
            standard1: std1.length,
            standard2: std2.length,
            standard3: std3.length
        };


        //  store in redis
        await redis.set(cacheKey, JSON.stringify(result), "EX", 3600); // 3600 mening 1 houre


        // resp.json({
        //   message: "Excel imported successfully",
        //   totalStudents: students.length,
        //   standard1: std1.length,
        //   standard2: std2.length,
        //   standard3: std3.length
        // });

        resp.json({
            message: "Excel imported successfully",
            source: "database",   //  added
            ...result
        });


    } catch (error) {
        console.log(error);
        resp.status(500).json({
            message: "Error importing excel"
        });
    }
};

// fatch all the data in database.

export const getAlltenkExcle = async(req,resp)=>{
    try {
        const page = parseInt(req.query.page) || 1 ;
        const limit = parseInt(req.query.limit) || 1000

        const cacheKey = `student:${page}:${limit}` // redis mate cache key banavi pade

        const cached = await redis.get(cacheKey)

        if (cached) {
            return resp.status(200).json({message:"redis cached",source:"redis",...JSON.parse(cached)})
        }

        const skip = (page - 1) * limit

        const getTenKExcel = await Student.find({}) 
        .skip(skip)
        .limit(limit)
        .lean();

        // const ids = students.map(s=>Number(s.id))

        const total =  await Student.countDocuments()

        const result  = {
            page,
            total,
            limit,
            data:getTenKExcel
        }
        await redis.set(cacheKey,JSON.stringify(result),"EX",3600)

        resp.status(200).json({message:"database responce",source:"database",...result})
    } catch (error) {
        console.log(error)
        return resp.status(500).json({message:"Getting tenKExcle file error"})
    }
}
