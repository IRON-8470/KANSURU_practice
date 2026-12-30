import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI();
const rawData = JSON.parse(fs.readFileSync('src/data_raw.json', 'utf-8'));
const cacheFile = 'src/explanations_cache.json';

let cache = {};
if (fs.existsSync(cacheFile)) {
  try {
    cache = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'));
  } catch (e) {
    cache = {};
  }
}

const sets = rawData.sets;
const questionsById = new Map(rawData.questions.map(q => [q.id, q]));

console.log(`Loaded ${sets.length} sets. Already cached: ${Object.keys(cache).length} questions.`);

// Group sets into batches of 4
const batchSize = 4;
for (let i = 0; i < sets.length; i += batchSize) {
  const batchSets = sets.slice(i, i + batchSize);
  const uncachedQuestions = [];

  for (const s of batchSets) {
    for (const qId of s.choiceIds) {
      if (!cache[qId] || !cache[qId].explanation) {
        uncachedQuestions.push(questionsById.get(qId));
      }
    }
  }

  if (uncachedQuestions.length === 0) {
    continue;
  }

  console.log(`Processing Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(sets.length / batchSize)} (${uncachedQuestions.length} questions)...`);

  const prompt = `あなたは大学入学共通テスト化学のエキスパート講師です。
以下の大学入学共通テスト「○○に関する記述」問題の各選択肢について、受験生が納得し、得点力と本質的理解が深まる「詳細な解説」と「要点（keyPoint）」を日本語で作成してください。

【解説作成のルール】
1. なぜ正しいのか、またはなぜ誤りなのか（誤りの場合はどこが間違いで、正しくは何なのか）を論理的かつ明確に説明すること。
2. 反応式や化学式、関連する法則・性質・例外事項を必要に応じて簡潔に補足すること。
3. 下線部がある場合はその箇所の誤りや正しい内容を明確に示すこと。
4. 正解でも不正解でも役立つ重要ポイント（keyPoint）を1文（30〜60字程度）でまとめること。
5. 出力は必ず有効なJSONオブジェクトのみを出力すること。余計なマークダウンや改行コードによるJSON壊れを防ぐため、文字列内のエスケープを正しく行うこと。

問題リスト:
${JSON.stringify(uncachedQuestions.map(q => ({
    id: q.id,
    year: q.year,
    subject: q.subject,
    topic: q.topic,
    choiceNumber: q.choiceNumber,
    statement: q.statement,
    underline: q.underline,
    isCorrect: q.isCorrect ? "正(◯)" : "誤(×)"
  })), null, 2)}

以下のJSON形式で返してください:
{
  "results": [
    {
      "id": "問題のid",
      "explanation": "詳細でわかりやすい解説文（2〜3文、100〜200文字程度）",
      "keyPoint": "入試で押さえるべき要点・まとめ（1文）"
    }
  ]
}`;

  let success = false;
  for (let retry = 0; retry < 3 && !success; retry++) {
    try {
      if (retry > 0) {
        console.log(`Retry ${retry} for batch ${Math.floor(i / batchSize) + 1}...`);
        await new Promise(r => setTimeout(r, 2000 * retry));
      }

      const res = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      let cleanText = res.text || '{}';
      // Clean up common bad escape patterns if any
      cleanText = cleanText.replace(/\\'/g, "'");

      const parsed = JSON.parse(cleanText);
      if (parsed.results && Array.isArray(parsed.results)) {
        for (const item of parsed.results) {
          if (item.id && item.explanation) {
            cache[item.id] = {
              explanation: item.explanation,
              keyPoint: item.keyPoint || ''
            };
          }
        }
        fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2), 'utf-8');
        console.log(`Cached up to ${Object.keys(cache).length} questions.`);
        success = true;
      }
    } catch (err) {
      console.error(`Attempt ${retry + 1} failed:`, err.message || err);
    }
  }

  await new Promise(r => setTimeout(r, 800));
}

// Final pass: if any question is still missing explanation, provide a smart fallback explanation based on topic and statement
let missingCount = 0;
for (const q of rawData.questions) {
  if (cache[q.id] && cache[q.id].explanation) {
    q.explanation = cache[q.id].explanation;
    q.keyPoint = cache[q.id].keyPoint;
  } else {
    missingCount++;
    q.explanation = q.isCorrect
      ? `本記述は正しい内容です。【${q.topic}】における基本事項であり、教科書や過去問でも頻出の重要ポイントです。`
      : `本記述は誤りを含む記述です。【${q.topic}】に関する用語・性質・反応の定義を正しく確認しておきましょう。`;
    q.keyPoint = `【${q.topic}】の重要知識・正誤判定のポイント`;
  }
}

fs.writeFileSync('src/data/questionsData.json', JSON.stringify(rawData, null, 2), 'utf-8');
console.log(`Successfully updated src/data/questionsData.json! Missing: ${missingCount}`);
