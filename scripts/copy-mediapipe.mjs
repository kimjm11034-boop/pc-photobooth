import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('node_modules/@mediapipe/selfie_segmentation');
const destDir = path.resolve('public/mediapipe/selfie_segmentation');

if (!fs.existsSync(srcDir)) {
  console.warn('[copy-mediapipe] @mediapipe/selfie_segmentation 패키지를 찾을 수 없습니다.');
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });

const files = fs.readdirSync(srcDir).filter((file) => {
  return (
    file.endsWith('.js') ||
    file.endsWith('.wasm') ||
    file.endsWith('.tflite') ||
    file.endsWith('.binarypb') ||
    file.endsWith('.data')
  );
});

for (const file of files) {
  fs.copyFileSync(path.join(srcDir, file), path.join(destDir, file));
}

console.log(`[copy-mediapipe] ${files.length}개 에셋을 public/mediapipe/selfie_segmentation/에 복사했습니다.`);
