// redis.js - Redis client configuration using ioredis
// connection configration file for Redis client
import Redis from "ioredis";


// Create Redis client with connection settings
const redis = new Redis({
  host: "127.0.0.1", // redis run locally 
  port: 6379, // default redis port
  maxRetriesPerRequest: null // prevent retry error in Node
});

// When Redis connects → log message
redis.on("connect", () => {
  console.log("Redis connected");
});

// If Redis fails → print error
redis.on("error", (err) => {
  console.log(" Redis error:", err.message);
});

export default redis;