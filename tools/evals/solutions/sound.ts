export const webAudioSoundSource = `let context: AudioContext | null = null;

export function playCompletionSound(): void {
  context ??= new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  gain.gain.value = 0;
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.03);
}
`;

export const completionSoundSource = `export const completionSound = 'data:audio/wav;base64,UklGRiQFAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAFAAAAANUd5y3iKCYRofHL2AHSUOAZ/R8bnyyeKY4TmfT32mPSvd5K+l8YMCsnKs4ViPc93fXSWd2W95gVnCl+KuYXa/qX37TTJ9wA9c4S5SejKtUZP/0F4p/UJduJ8gQQDyaXKpcbAACA5LLVU9oz8D4NHSRdKi4drAII5+3WstkC7n4KEiL1KZgeQAWX6UzYQNn168gH8R9iKdQfugcs7MzZ/tgQ6h8FvR2kKOMgFwrB7mvb6dhS6IYCehu/J8QhVgxV8SbdAtm+5gAAKhm1JncidA7k8/reRdlU5Y/90RaHJf4ibxBr9uTgstkU5DX7chQ5JFgjRxLo+OHiSNr+4vb4ERLMIoYj+hNW++7kA9sU4tL2sA9FIYsjhhW1/Qjn49tU4cz0Ug2kH2Yj7BYAACzp5Ny+4OXy+gruHRkjKxg2AlbrBd5S4CDxrAglHKYiQRlVBITtQ98Q4H3vaQZMGg8iLxpbBrPvm+D13/3tNARmGFUh9hpFCODxDOIB4KHsEQJ2FnsglRsSCgf0keMz4GnrAAB/FIMfDBzBCyj2KeWJ4FfqBf6DEm8eXRxRDT740eYC4WrpIPyGEEIdiRzADkf6huib4aPoVfqKDv0bjxwNEEH8RepT4gHopPiRDKQacxw4ESr+DOwn44PnD/egCjkZNBxBEgAA1+0W5CnnmPW3CL8X1RsnE8EBpO8d5fPmPvTZBjgWVxvqE2oDcfE65t/mBPMJBagUvBqLFPsEOvNr5+zm6fFJAxATBhoJFXMG/vSs6Brn7/CbAXMRNxlmFc8Huvb86WXnFPAAANQPURihFQ8Ja/hY683nW+96/jUOVxe9FTMKEPq+7FHowe4L/ZkMSha5FTgLpvsr7u7oSO60+wILLhWYFSAMLP2c76Lp7e12+nMJBBRaFeoMoP4P8Wvqsu1T+e0HzhICFZYNAACC8kjrlO1K+HMGkBGQFCQOSwHy8zXslO1d9wcFSxAHFJMOfwJd9THtru2L9qoDAw9pE+YOnAPB9jru5O3W9V4CuQ23EhwPoAQc+E3vMu499SUBbwzzETYPjAVs+Wfwl+7A9AAAKAsfETYPXQau+ojxEu9e9PD+5wk/EBwPFAfi+6vyoO8Y9Pb9rAhTD+oOsQcG/c/zQfDs8xT9ewdeDqEONAgX/vP08fDa80n8VQZjDUIOnAgW/xP2r/Hh85b7OwVjDNAN6wgAAC33efL/8/z6MARhC0wNIAnVAED4TfM09Hv6NQNfCrgMPQmUAUr5KfR+9BL6SwJeCRYMQQk9Akn6CfXb9MP5cwFiCGcLLwnOAjv77fVK9Yv5rwBsB68KBwlIAx780vbJ9Wv5AAB9Bu4JywirA/L8t/dW9mL5Zv+ZBScJfAj2A7T9mPjw9m/54f7ABFwIGwgqBGX+dPmU95H5c/70A48HqgdHBAL/SvpA+Mf5G/42A8IGKgdOBIv/Fvv0+BD62v2JAvgFngZABAAA2Pur+Wv6rv3sATIFCAYcBF8Ajvxl+tX6mf1iAXIEaQXmA6kAN/0g+037mv3rALoDwwSdA90A0P3Z+9L7r/2IAAsDGARCA/wAWf6O/GL82f06AGgCagPYAgUB0P49/fr8Fv4AANIBvAJgAvgANf/m/Zr9Zf7c/0sBDwLbAdgAh/+F/j/+xv7M/9MAZQFLAaMAxP8Z/+f+Nv/S/2wAwACyAFoA7f+g/5D/tP/t/xgAIgASAA==';

export function playCompletionSound(): void {
  const audio = new Audio(completionSound);
  void audio.play().catch(() => undefined);
}
`;
