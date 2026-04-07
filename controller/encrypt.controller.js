import { encryptData, decryptData } from "../utils/AES.js";
import redis from "../config/redis.js";
import Crypto from "../models/crypto.model.js";


// encrypt API (no change)
export const encrypt = async (req, res) => {
  try {
    const { data } = req.body;

    if (!data) {
      return res.status(400).json({ message: "Data is required" });
    }

    const encrypted = encryptData(data);

    // res.json({
    //   encrypted
    // });
    await Crypto.create({ encrypted }); // Store encrypted data in MongoDB
    return res.status(200).json({message:"Data encrypted successfully", encrypted });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// decrypt API with Redis cache
export const decrypt = async (req, res) => {
  try {
    const { encrypted } = req.body;

    const cacheKey = `decrypt:${encrypted}`; // Create Redis key based on encrypted string
 
    // 1. check redis
    const cachedData = await redis.get(cacheKey); //  Check if data exists in Redis 


    // Redis → return immediately
// (no decrypt again)

    if (cachedData) {
      return res.json({
        source: "redis",
        decrypted: cachedData
      });
    }
    // 2. get from DB
    const dbData = await Crypto.findOne({ encrypted });

    if (!dbData) {
      return res.status(404).json({
        message: "Data not found"
      });
    }

    // 2. decrypt
    const decrypted = decryptData(dbData.encrypted);

    // 3. store in redis key,value,expire time 3600:(1 hour)
    await redis.set(cacheKey, decrypted, "EX", 3600);

    res.json({
      source: "database",
      decrypted
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// export const updateRedis = async (req, res) => {
//   try {
//     const { encrypted, newData } = req.body;

//     const cacheKey = `decrypt:${encrypted}`; //Same Redis key as decrypt API

//     // encrypt new data
//     const newEncrypted = encryptData(newData);

//     // decrypt for storing
//     const decrypted = decryptData(newEncrypted);

//     // update redis
//     await redis.set(cacheKey, decrypted, "EX", 3600);

//     res.json({
//       message: "Redis updated",
//       decrypted
//     });

//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };


export const updateRedis = async (req, res) => {
  try {
    const { encrypted, newData } = req.body;

    const cacheKey = `decrypt:${encrypted}`;

    // update redis
    await redis.set(cacheKey, newData, "EX", 3600);

    res.json({
      message: "Redis updated successfully",
      newData
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};