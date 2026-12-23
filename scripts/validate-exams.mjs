import fs from 'node:fs';
import path from 'node:path';

const dataPath = path.resolve('src/data/builtinVsatData.json');
const publicDir = path.resolve('public');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

let errors = 0;
let totalQuestions = 0;
let missingExplanations = 0;
const validTypes = new Set(['tf', 'mcq', 'match', 'short']);

for (const [examId, exam] of Object.entries(data)) {
  if (!Array.isArray(exam.questions) || exam.questions.length === 0) {
    console.error(`[ERROR] ${examId}: missing or empty questions array`);
    errors++;
    continue;
  }
  const seenNums = new Set();
  exam.questions.forEach((q, idx) => {
    totalQuestions++;
    const num = q.number ?? idx + 1;
    if (seenNums.has(num)) {
      console.error(`[ERROR] ${examId} Q${num}: duplicate question number`);
      errors++;
    }
    seenNums.add(num);
    if (!validTypes.has(q.type)) {
      console.error(`[ERROR] ${examId} Q${num}: invalid type "${q.type}"`);
      errors++;
    }
    if (!q.stem || !String(q.stem).trim()) {
      console.error(`[ERROR] ${examId} Q${num}: empty stem`);
      errors++;
    }
    if (q.answer === undefined || q.answer === null) {
      console.error(`[ERROR] ${examId} Q${num}: missing answer`);
      errors++;
    }
    if (q.type === 'tf' && (!Array.isArray(q.items) || !Array.isArray(q.answer) || q.items.length !== q.answer.length)) {
      console.error(`[ERROR] ${examId} Q${num}: tf items/answer length mismatch`);
      errors++;
    }
    if (q.type === 'mcq' && (!Array.isArray(q.options) || q.options.length < 2)) {
      console.error(`[ERROR] ${examId} Q${num}: mcq options missing`);
      errors++;
    }
    if (q.type === 'match' && (!Array.isArray(q.col1) || !Array.isArray(q.col2) || typeof q.answer !== 'object')) {
      console.error(`[ERROR] ${examId} Q${num}: match schema invalid`);
      errors++;
    }
    if (q.image) {
      const imgFile = path.join(publicDir, String(q.image).replace(/^\/+/, ''));
      if (!fs.existsSync(imgFile)) {
        console.error(`[ERROR] ${examId} Q${num}: missing image file ${q.image}`);
        errors++;
      }
    }
    if (!q.explanation || !String(q.explanation).trim()) {
      missingExplanations++;
    }
  });
}

console.log(`Validated ${Object.keys(data).length} exams, ${totalQuestions} questions.`);
console.log(`Missing explanations (info only): ${missingExplanations}/${totalQuestions}`);
if (errors > 0) {
  console.error(`FAILED with ${errors} structural errors.`);
  process.exit(1);
}
console.log('ALL EXAMS PASSED STRUCTURAL VALIDATION.');
