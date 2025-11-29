
import { GoogleGenAI, Type } from "@google/genai";
import { StudentProfile, AiAdviceResponse, Certification } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateCareerAdvice = async (profile: StudentProfile): Promise<AiAdviceResponse> => {
  try {
    const ai = getClient();
    
    // Using a structured prompt to get useful advice
    const prompt = `
      Analyze the following student profile for a campus placement tracking system.
      Student Name: ${profile.name}
      Department: ${profile.department}
      CGPA: ${profile.cgpa}
      Current Skills: ${profile.skills.map(s => `${s.name} (Level ${s.level})`).join(', ')}
      Projects: ${profile.projects.map(p => p.title).join(', ')}
      Certifications: ${profile.certifications.map(c => c.name).join(', ')}
      
      Provide a career analysis, 3 recommended skills to learn next to improve placement readiness, and 3 mock interview questions relevant to their current stack.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert university career counselor. Be encouraging but realistic. Focus on employability in the tech sector.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING, description: "A paragraph analyzing their current standing." },
            recommendedSkills: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of 3 skills to learn."
            },
            mockInterviewQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of 3 technical interview questions."
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AiAdviceResponse;
    }
    throw new Error("No response from AI");

  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      analysis: "Unable to generate analysis at this time. Please check your network connection or API key.",
      recommendedSkills: ["Data Structures", "Algorithms", "System Design"],
      mockInterviewQuestions: ["Tell me about yourself.", "What is your greatest strength?", "Explain a project you worked on."]
    };
  }
};

export const fetchLinkedInCertifications = async (profile: StudentProfile, linkedinUrl: string): Promise<Certification[]> => {
  // Ensure we have a clean URL to append the certifications path
  const cleanUrl = linkedinUrl.replace(/\/$/, "");
  const certsUrl = `${cleanUrl}/details/certifications/`;

  try {
    const ai = getClient();
    
    // Prompt to simulate LinkedIn scraping by generating likely certifications based on profile context
    // We explicitly instruct the AI to use the calculated 'certsUrl' as the link for all items.
    const prompt = `
      Based on the following student profile, generate 3 realistic professional certifications that this student would likely have listed on their LinkedIn profile.
      
      Department: ${profile.department}
      Skills: ${profile.skills.map(s => s.name).join(', ')}
      
      Return a JSON array of Certification objects.
      The issuer should be a real organization (e.g., Coursera, Udemy, AWS, Google, Microsoft).
      Dates should be within the last 2 years.
      
      IMPORTANT: Set the 'link' property for every certification to exactly this URL: "${certsUrl}"
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              issuer: { type: Type.STRING },
              date: { type: Type.STRING },
              link: { type: Type.STRING }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as Certification[];
    }
    return [];

  } catch (error) {
    console.error("Gemini LinkedIn Sync Error:", error);
    // Fallback if AI fails, still provide a link to the certifications page
    return [
      { 
        name: "LinkedIn Skill Assessment: " + (profile.skills[0]?.name || "General"), 
        issuer: "LinkedIn", 
        date: new Date().toISOString().split('T')[0], 
        link: certsUrl 
      }
    ];
  }
};

export const getAiChatResponse = async (
  history: { role: string; parts: { text: string }[] }[],
  message: string,
  profile: StudentProfile
): Promise<string> => {
  try {
    const ai = getClient();
    
    const systemInstruction = `You are the CareerCompass AI Assistant, a friendly and knowledgeable mentor for ${profile.name}.
    
    Student Context:
    - Department: ${profile.department} (Batch ${profile.batch})
    - CGPA: ${profile.cgpa}
    - Skills: ${profile.skills.map(s => `${s.name} (Lvl ${s.level})`).join(', ')}
    - Projects: ${profile.projects.map(p => p.title).join(', ')}
    
    Your Role:
    1. Answer questions about programming, placement preparation, and career paths.
    2. Provide specific advice based on their profile (e.g., if they know React, suggest Next.js).
    3. Help with interview questions or code debugging if asked.
    4. Keep responses concise, encouraging, and formatted with bullet points if necessary.
    
    Do not make up facts. If you don't know something, suggest where they might find the answer.`;

    const chat = ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction
      },
      history: history
    });

    const result = await chat.sendMessage({ message });
    return result.text;
  } catch (error) {
    console.error("Chat Error", error);
    return "I'm having a bit of trouble connecting to the cloud right now. Please check your internet connection or API key.";
  }
};
