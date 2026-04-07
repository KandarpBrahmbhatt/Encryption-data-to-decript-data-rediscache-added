import express from 'express';
import dotenv from 'dotenv';
import cryptoRoutes from './routes/encrypt.routes.js';
import connectDb from './config/db.js';
import studentRoutes from './routes/student.routes.js';
dotenv.config();

const app = express();

app.use(express.json());

app.use("/", cryptoRoutes);
app.use("/api/student", studentRoutes);

const port = process.env.PORT || 8080;
app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
    connectDb();
})

export default app;