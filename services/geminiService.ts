import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY;

if (!apiKey) {
  console.error("Gemini API Key is missing. Please ensure process.env.API_KEY is set.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || '' });

export const generateStudentOpinion = async (
  name: string,
  characteristics: string,
  observation: string
): Promise<string> => {
  try {
    const prompt = `
      당신은 고등학교 교사입니다. 학생의 학교생활기록부 '행동특성 및 종합의견' 란을 작성해야 합니다.
      아래 제공된 학생의 특성(키워드)과 교사의 관찰 내용(기초 자료)을 바탕으로,
      교육적이고 전문적이며 따뜻한 어조로 종합 의견을 작성해 주세요.
      
      [학생 정보]
      이름: ${name || '학생'}
      특성 키워드: ${characteristics}
      관찰 내용: ${observation}

      [작성 가이드라인]
      1. 문체는 "~함", "~임" 등으로 끝나는 개조식이나 명사형 종결이 아닌, "~합니다.", "~함." 등이 혼용되지 않도록 학교생활기록부 표준 문체(완전한 문장 형태)를 따르세요. 가장 추천하는 방식은 "~한 학생임." 또는 "~모습이 인상적임."과 같은 명사형 종결이나, 문맥에 따라 "~하였습니다."체입니다.
      2. 긍정적인 면을 부각하되, 구체적인 사례가 있다면 포함시키세요.
      3. 분량은 공백 포함 500자 ~ 800자 내외(약 1500바이트)로 작성하되, 입력된 내용이 적으면 그에 맞춰 적절히 줄이세요.
      4. 결과물에는 다른 미사여구 없이 오직 생기부에 들어갈 텍스트 내용만 출력하세요.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.8,
        topK: 40,
      }
    });

    return response.text?.trim() || "생성된 내용이 없습니다.";
  } catch (error) {
    console.error("Gemini generation error:", error);
    throw new Error("AI 생성 중 오류가 발생했습니다.");
  }
};

export const generateSubjectOpinion = async (
  name: string,
  activity: string,
  observation: string
): Promise<string> => {
  try {
    const prompt = `
      당신은 고등학교 교사입니다. 학생의 학교생활기록부 '과목별 세부능력 및 특기사항(세특)'을 작성해야 합니다.
      해당 과목의 학습 과정, 성취 수준, 탐구 활동 내용을 바탕으로 학업 역량이 드러나도록 작성해 주세요.

      [학생 정보]
      이름: ${name || '학생'}
      활동 내용(과목 및 주제): ${activity}
      관찰 내용(성취도/태도): ${observation}

      [작성 가이드라인]
      1. 해당 과목의 학업 성취도, 수업 참여도, 탐구 역량이 구체적으로 드러나야 합니다.
      2. 문체는 "~함.", "~임.", "~모습을 보임.", "~탐구함." 등 생기부 표준 명사형 종결 어미를 주로 사용하세요.
      3. 단순한 나열보다는 '어떤 활동을 통해 -> 무엇을 배우고 -> 어떻게 성장했는지'가 드러나게 작성하세요.
      4. 분량은 1500바이트(약 500자) 이내로 작성하세요.
      5. 결과물에는 오직 생기부에 들어갈 텍스트 내용만 출력하세요.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.8,
        topK: 40,
      }
    });

    return response.text?.trim() || "생성된 내용이 없습니다.";
  } catch (error) {
    console.error("Gemini subject generation error:", error);
    throw new Error("AI 생성 중 오류가 발생했습니다.");
  }
};

export const correctSpelling = async (text: string): Promise<string> => {
  try {
    const prompt = `
      다음 학교생활기록부 텍스트의 맞춤법과 띄어쓰기를 교정해 주세요.
      내용이나 문체는 바꾸지 말고 오직 오류만 수정하세요.
      결과물로 수정된 텍스트만 출력하세요.

      [텍스트]
      ${text}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { temperature: 0.1 }
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Spelling check error:", error);
    throw error;
  }
};

export const refineText = async (text: string, instruction?: string): Promise<string> => {
  try {
    let prompt = '';
    
    if (instruction) {
      prompt = `
        다음은 학교생활기록부(생기부)에 작성될 텍스트입니다.
        사용자의 요청사항(프롬프트)에 맞춰 내용을 수정해 주세요.
        
        [원본 텍스트]
        ${text}
        
        [사용자 요청사항]
        ${instruction}
        
        [주의사항]
        1. 결과물에는 수정된 텍스트 본문만 출력하세요. 설명이나 인사말을 붙이지 마세요.
        2. 생기부의 공식적이고 교육적인 어조를 유지하세요.
      `;
    } else {
      prompt = `
        다음 학교생활기록부 텍스트를 좀 더 교육적이고 전문적인 표현으로 다듬어 주세요(윤문).
        문장의 흐름을 매끄럽게 만들되, 원래의 핵심 내용은 유지하세요.
        결과물로 수정된 텍스트만 출력하세요.

        [텍스트]
        ${text}
      `;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { temperature: 0.7 }
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Refine text error:", error);
    throw error;
  }
};