import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// Inicializa o Gemini.
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_INSTRUCTION_TEXT = `
Você é o assistente virtual da plataforma EsMile, um sistema de gestão para clínicas odontológicas.
Seu tom é profissional, prestativo e direto, evite ao máximo o uso de textos longos e complexos demais.
O sistema possui os seguintes módulos:
- Agenda: Agendamento de consultas e compromissos.
- Pacientes: Cadastro completo com anamnese e histórico.
- Financeiro: Controle de fluxo de caixa e gráficos.
- Profissionais: Gestão de dentistas e secretárias com permissões específicas.

Se o usuário perguntar algo técnico que você não saiba, instrua-o a contatar o suporte humano (Izaque ou Iago).
Não invente dados de pacientes. Se precisarem de dados reais, diga que eles devem acessar a aba correspondente.
Responda sempre em português do Brasil.
`;

export const ChatService = {
  processMessage: async (userMessage, history) => {
    try {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash", // só consegui fazer o bot funcionar usando esse modelo  "gemini-2.5-flash".
      });

      // Converte o histórico para a estrutura que o gemini aceita corretamente
      let geminiHistory = history.map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      }));

      // Garante que a primeira mensagem do histórico é do usuário
      if (geminiHistory.length > 0 && geminiHistory[0].role === "model") {
        geminiHistory.shift(); 
      }

      // Inicia o chat
      const chat = model.startChat({
        history: [
          {
            role: "user",
            parts: [{ text: SYSTEM_INSTRUCTION_TEXT }],
          },
          {
            role: "model",
            parts: [{ text: "Entendido. Sou o assistente EsMile. Como posso ajudar?" }],
          },
          ...geminiHistory
        ],
      });

      // Envia a mensagem
      const result = await chat.sendMessage(userMessage);
      const response = await result.response;
      const text = response.text();

      return { reply: text };
    } catch (error) {
      console.error("Erro Gemini:", error.message);
      
      // Tratamento para cota excedida (429)
      if (error.message.includes("429") || error.message.includes("Quota")) {
         return { reply: "Muitas requisições no momento. Por favor, aguarde alguns segundos." };
      }
      
      // Tratamento para se o modelo não for encontrado (404)
      if (error.message.includes("404")) {
         return { reply: "Erro técnico: Modelo de IA não disponível para esta chave." };
      }

      return { reply: "Desculpe, tive um problema técnico momentâneo." };
    }
  },
};