/** 화면을 파일 하나로 합친다. 웹에 올리거나 한 파일로 옮길 때 쓴다. */
import { readFileSync, writeFileSync } from 'node:fs';

for (const [page, script, out] of [
  ['index.html', 'dist/app.js', 'dist/editor.html'],
  ['animator.html', 'dist/animator.js', 'dist/animator.html'],
  ['solver-test.html', 'dist/solver-test.js', 'dist/solver-test.html'],
]) {
  const code = readFileSync(script, 'utf8').replaceAll('</script', '<\\/script');
  writeFileSync(out, readFileSync(page, 'utf8').replace(`<script src="${script}"></script>`, () => `<script>\n${code}</script>`));
}
