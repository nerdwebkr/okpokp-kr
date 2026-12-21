// 모래시계 아래에 나오는 수식: 왼쪽 숫자(%)와 값이 똑같은 짧은 수식. 2026-12-20 사용자 "모래시계 폭에 맞게 짧은 수식만"
// 여기 있는 숫자만 순서대로 나옴. 줄을 더하거나 빼면 나오는 숫자도 같이 바뀜
const FORMULAS = {
  1: String.raw`0!`,               // 0! = 1
  2: String.raw`2!`,               // 2×1
  3: String.raw`\binom{3}{1}`,     // 3개 중 1개 고르기
  4: String.raw`2^2`,              // 2×2
  5: String.raw`\binom{5}{1}`,     // 5개 중 1개 고르기
  6: String.raw`3!`,               // 3×2×1
  9: String.raw`3^2`,              // 3×3
  15: String.raw`\binom{6}{2}`,    // 6개 중 2개 고르기
  20: String.raw`\binom{6}{3}`,    // 6개 중 3개 고르기
  27: String.raw`3^3`,             // 3×3×3
  32: String.raw`2^5`,             // 2를 5번 곱하기
  36: String.raw`6^2`,             // 6×6
  49: String.raw`7^2`,             // 7×7
  56: String.raw`\binom{8}{3}`,    // 8개 중 3개 고르기
  64: String.raw`2^6`,             // 2를 6번 곱하기
  70: String.raw`\binom{8}{4}`,    // 8개 중 4개 고르기
  81: String.raw`3^4`,             // 3을 4번 곱하기
  100: String.raw`10^2`,           // 10×10
};
