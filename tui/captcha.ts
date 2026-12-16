/** 从验证码 SVG Base64 里取出算式，例如 `3+4=?`。不读取答案。 */
export function captchaQuestion(imgBase64: string): string {
  const xml = Buffer.from(imgBase64, 'base64').toString('utf8');
  const text = xml.match(/<text\b[^>]*>([^<]+)<\/text>/)?.[1]?.trim();
  if (!text) {
    throw new Error('验证码图片里没有算式');
  }
  return text;
}
