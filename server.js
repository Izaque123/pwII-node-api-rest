import express from "express";
import cors from "cors";
import agendaRoutes from "./src/routes/agenda.routes.js";
import pacientesRoutes from "./src/routes/pacientes.routes.js";
import authRoutes from "./src/routes/auth.routes.js";
import professionalsRoutes from "./src/routes/professionals.routes.js";
import retornosRoutes from "./src/routes/retornos.routes.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import db from "./src/config/database.js";
import chatRoutes from "./src/routes/chat.routes.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rotas públicas
app.use("/api/auth", authRoutes);

// Rotas da aplicação
app.use("/api/agenda", agendaRoutes);
app.use("/api/pacientes", pacientesRoutes);
app.use("/api/professionals", professionalsRoutes);
app.use("/api/retornos", retornosRoutes);
app.use("/api/chat", chatRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "API REST para gerenciamento de agenda e pacientes",
    version: "1.0.0",
    database: "SQLite",
    endpoints: {
      auth: "/api/auth",
      agenda: "/api/agenda",
      pacientes: "/api/pacientes",
      professionals: "/api/professionals",
      retornos: "/api/retornos",
    },
  });
});

app.use(errorHandler);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Rota não encontrada",
    path: req.path,
  });
});

process.on("SIGINT", () => {
  db.close();
  console.log("\nConexão com o banco de dados fechada");
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Documentação: http://localhost:${PORT}`);
  console.log(`Banco de dados: SQLite`);
});
