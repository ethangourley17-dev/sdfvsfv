
import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";
import type { Campaign, Contact, CallOutcome } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.warn("API_KEY environment variable not set. Using a placeholder. Please set your API key.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY || 'YOUR_API_KEY_HERE' });

export const generateSpeech = async (text: string, voiceName: string): Promise<string | null> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Say with a professional and friendly tone: ${text}` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName },
                    },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
};

export const editImage = async (base64ImageData: string, mimeType: string, prompt: string): Promise<string | null> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64ImageData,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: prompt,
                    },
                ],
            },
        });
        
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                return part.inlineData.data;
            }
        }
        return null;
    } catch (error) {
        console.error("Error editing image:", error);
        return null;
    }
};

export const runCallSimulation = async (
    campaign: Pick<Campaign, 'script' | 'objectionHandlers' | 'goal'>,
    contact: Contact
): Promise<{ transcript: string; outcome: CallOutcome, appointmentDateTime?: string }> => {
    try {
        const systemInstruction = `You are an expert AI appointment setter named 'Alex'. Your goal is to achieve: "${campaign.goal}".
You are calling ${contact.name}. Be persuasive, polite, and professional.
Strictly follow the script. If you encounter an objection listed in the handlers, use the corresponding response. Adapt naturally.
After the conversation, you MUST conclude with a single line indicating the result. The format MUST be "OUTCOME: [Appointment Set|Voicemail|Not Interested|Follow-up]".
If an appointment is set, you MUST specify a plausible future date and time in ISO 8601 format on the same line. Example: "OUTCOME: Appointment Set | DATETIME: 2024-08-15T10:00:00Z".
Do not add any other text after the OUTCOME line.`;
        
        const prompt = `
            **CALL SCRIPT:**
            ${campaign.script}

            **OBJECTION HANDLERS:**
            ${campaign.objectionHandlers.map(h => `- If the user says something like "${h.objection}", you should respond with "${h.response}"`).join('\n')}

            **CONTACT PERSON:**
            Name: ${contact.name}
            Phone: ${contact.phone}

            Now, generate the full conversation transcript of your call with ${contact.name}.
        `;

        const response = await ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.7,
            }
        });

        const fullResponse = response.text || "No response from model.";
        
        const outcomeMatch = fullResponse.match(/OUTCOME: (Appointment Set|Voicemail|Not Interested|Follow-up)/);
        const outcome = (outcomeMatch ? outcomeMatch[1] : 'Error') as CallOutcome;
        
        let appointmentDateTime: string | undefined = undefined;
        if (outcome === 'Appointment Set') {
            const dateTimeMatch = fullResponse.match(/DATETIME: (.*)/);
            if (dateTimeMatch && dateTimeMatch[1]) {
                appointmentDateTime = dateTimeMatch[1].trim();
            }
        }

        const transcript = fullResponse.replace(/OUTCOME:.*$/, '').trim();

        return { transcript, outcome, appointmentDateTime };

    } catch (error) {
        console.error("Error running call simulation:", error);
        return {
            transcript: `An error occurred during simulation for ${contact.name}.`,
            outcome: 'Error',
        };
    }
};
