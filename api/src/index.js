import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import tripRoutes from "./routes/tripRoutes.js";
import invitationRoutes from './routes/invitationRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import { notFound, errorHandler } from "./middlewares/errorMiddleware.js";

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

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/expenses', expenseRoutes);

// Middlewares de manejo de errores (siempre al final)
app.use(notFound);
app.use(errorHandler);

 // Arranque del servidor despues de conectar con la base de datos
// connectDB().then(() => {
//     app.listen(PORT, () => {
//         console.log(`Servidor Trip Math API corriendo en http://localhost:${PORT}`);
//     });
// });

// Solo levantamos el puerto si no estamos ejecutando Mocha
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor Trip Math API corriendo en http://localhost:${PORT}`);
    });
  });
}

export default app;