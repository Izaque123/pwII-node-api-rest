import { GoogleGenerativeAI } from "@google/generative-ai";

// Inicializa o Gemini
// Certifique-se de ter GEMINI_API_KEY no seu .env
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `
Você é o assistente virtual da plataforma EsMile, um sistema de gestão para clínicas odontológicas.
Seu tom é profissional, prestativo e direto.
O sistema possui os seguintes módulos:
- Agenda: Agendamento de consultas e compromissos.
- Pacientes: Cadastro completo com anamnese e histórico.
- Financeiro: Controle de fluxo de caixa e gráficos.
- Profissionais: Gestão de dentistas e secretárias com permissões específicas.

Se o usuário perguntar algo técnico que você não saiba, instrua-o a contatar o suporte humano (Izaque ou Iago).
Não invente dados de pacientes. Se precisarem de dados reais, diga que eles devem acessar a aba correspondente.
`;

export const ChatService = {
  processMessage: async (userMessage, history) => {
    try {
      // 1. Configura o modelo com a instrução do sistema
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash", // Modelo rápido e eficiente
        systemInstruction: SYSTEM_PROMPT
      });

      // 2. Converte o histórico do formato OpenAI (frontend) para Gemini
      // Frontend envia: { role: 'user' | 'assistant', content: 'texto' }
      // Gemini espera: { role: 'user' | 'model', parts: [{ text: 'texto' }] }
      const geminiHistory = history.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      // 3. Inicia o chat com o histórico
      const chat = model.startChat({
        history: geminiHistory,
      });

      // 4. Envia a nova mensagem
      const result = await chat.sendMessage(userMessage);
      const response = await result.response;
      const text = response.text();

      return { reply: text };

    } catch (error) {
      console.error("Erro no serviço de Chat (Gemini):", error);
      throw new Error('Falha ao comunicar com a IA');
    }
  }
};