import fs from 'node:fs';
import path from 'node:path';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';

const tasksWasmSrc = path.resolve('node_modules/@mediapipe/tasks-vision/wasm');
const tasksWasmDest = path.resolve('public/mediapipe/tasks-vision/wasm');
const modelDest = path.resolve('public/mediapipe/selfie_multiclass_256x256.tflite');

async function copyTasksVisionAssets() {
  if (!fs.existsSync(tasksWasmSrc)) {
    console.warn('[copy-mediapipe] @mediapipe/tasks-vision 패키지를 찾을 수 없습니다.');
    return;
  }

  fs.mkdirSync(tasksWasmDest, { recursive: true });
  const files = fs.readdirSync(tasksWasmSrc).filter((file) => file.startsWith('vision_wasm_'));
  for (const file of files) {
    fs.copyFileSync(path.join(tasksWasmSrc, file), path.join(tasksWasmDest, file));
  }
  console.log(`[copy-mediapipe] Tasks Vision WASM ${files.length}개 복사 완료`);
}

async function ensureMulticlassModel() {
  fs.mkdirSync(path.dirname(modelDest), { recursive: true });
  if (fs.existsSync(modelDest) && fs.statSync(modelDest).size > 1_000_000) {
    console.log('[copy-mediapipe] selfie_multiclass_256x256.tflite 모델이 이미 준비되어 있습니다.');
    return;
  }

  console.log('[copy-mediapipe] selfie_multiclass_256x256.tflite 다중클래스 누끼 모델 다운로드 중...');
  const res = await fetch(MODEL_URL);
  if (!res.ok) {
    throw new Error(`모델 다운로드 실패: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(modelDest, buf);
  console.log(`[copy-mediapipe] 모델 다운로드 완료 (${(buf.length / 1024 / 1024).toFixed(1)} MB)`);
}

await copyTasksVisionAssets();
await ensureMulticlassModel();
