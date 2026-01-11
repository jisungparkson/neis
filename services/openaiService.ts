import OpenAI from 'openai';

const apiKey = import.meta.env.VITE_OPENAI_API_KEY;

if (!apiKey) {
  console.error("OpenAI API Key is missing. Please check .env.local");
}

const openai = new OpenAI({
  apiKey: apiKey,
  dangerouslyAllowBrowser: true // 클라이언트 사이드 실행 허용
});

// 1. 행동특성 및 종합의견 생성
export const generateStudentOpinion = async (
  name: string,
  characteristics: string,
  observation: string
): Promise<string> => {
  try {
    const prompt = `
      당신은 고등학교 교사입니다. 학생의 학교생활기록부 '행동특성 및 종합의견' 란을 작성해야 합니다.
      아래 정보를 바탕으로 교육적이고 따뜻한 어조로 500자 내외로 작성해 주세요.
      
      - 학생 이름: ${name}
      - 특성 키워드: ${characteristics}
      - 관찰 내용: ${observation}
      
      [조건]
      1. "~함", "~임" 같은 명사형 종결 어미를 사용하세요.
      2. 긍정적인 면을 부각하세요.
      3. 오직 생기부에 들어갈 텍스트만 출력하세요.
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

    return completion.choices[0].message.content || "생성 실패";
  } catch (error) {
    console.error("OpenAI Error:", error);
    throw new Error("AI 생성 중 오류가 발생했습니다.");
  }
};

// 2. 과목별 세특 생성
export const generateSubjectOpinion = async (
  name: string,
  activity: string,
  observation: string
): Promise<string> => {
  try {
    const prompt = `
      당신은 고등학교 교사입니다. '과목별 세부능력 및 특기사항'을 작성해 주세요.
      
      - 학생 이름: ${name}
      - 활동 내용: ${activity}
      - 성취/태도: ${observation}
      
      [조건]
      1. 학업 성취도와 탐구 역량이 드러나게 작성하세요.
      2. "~함", "~임" 등 명사형 종결 어미를 사용하세요.
      3. 오직 텍스트 내용만 출력하세요.
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

    return completion.choices[0].message.content || "생성 실패";
  } catch (error) {
    console.error("OpenAI Error:", error);
    throw error;
  }
};

// 3. 맞춤법 검사
export const correctSpelling = async (text: string): Promise<string> => {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "당신은 맞춤법 교정기입니다. 입력된 텍스트의 맞춤법과 띄어쓰기만 수정하여 결과만 출력하세요." },
        { role: "user", content: text }
      ],
      temperature: 0.1,
    });

    return completion.choices[0].message.content || text;
  } catch (error) {
    console.error("OpenAI Error:", error);
    throw error;
  }
};

// 4. 문장 다듬기 (Refine)
export const refineText = async (text: string, instruction?: string): Promise<string> => {
  try {
    const systemPrompt = instruction 
      ? `사용자의 요청("${instruction}")에 맞춰 내용을 수정해 주세요.`
      : "텍스트를 더 교육적이고 전문적인 표현으로 다듬어 주세요 (윤문).";

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text }
      ],
      temperature: 0.7,
    });

    return completion.choices[0].message.content || text;
  } catch (error) {
    console.error("OpenAI Error:", error);
    throw error;
  }
};