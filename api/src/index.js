import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { connectDB } from "./config/db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware globales
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
}));
app.use(express.json());

// Ruta de verificación
 app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'Trip Math API' });
 });

 // Espacio para rutas

 // Arranque del servidor despues de conectar con la base de datos
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Servidor Trip Math API corriendo en http://localhost:${PORT}`);
    });
});