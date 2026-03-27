import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export type ConversionType = 'transcribe' | 'summarize' | 'professional' | 'translate';

export async function convertVoice(base64Audio: string, type: ConversionType, targetLanguage: string = 'English') {
  const model = "gemini-3-flash-preview";
  
  let prompt = "";
  switch (type) {
    case 'transcribe':
      prompt = "Transcribe this audio exactly as spoken.";
      break;
    case 'summarize':
      prompt = "Transcribe this audio and provide a concise summary of the key points.";
      break;
    case 'professional':
      prompt = "Transcribe this audio and rewrite it to sound professional, polite, and clear, suitable for a business email or message.";
      break;
    case 'translate':
      prompt = `Transcribe this audio and translate it into ${targetLanguage}.`;
      break;
  }

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "audio/webm",
              data: base64Audio,
            },
          },
        ],
      },
    ],
  });

  return response.text;
}

export async function speakText(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (base64Audio) {
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Gemini TTS returns 16-bit PCM, 24000Hz, mono
    const pcmData = new Int16Array(bytes.buffer);
    const audioContext = new AudioContext({ sampleRate: 24000 });
    const audioBuffer = audioContext.createBuffer(1, pcmData.length, 24000);
    const channelData = audioBuffer.getChannelData(0);
    
    // Convert 16-bit PCM to float32 [-1.0, 1.0]
    for (let i = 0; i < pcmData.length; i++) {
      channelData[i] = pcmData[i] / 32768;
    }
    
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    source.start();
  }
}
