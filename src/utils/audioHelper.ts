/** 使用 Web Audio API 播放一个短 beep 声（约 120ms） */
export function playBeep(): void {
  try {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = 880;
    gain.gain.value = 0.3;

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.12);

    // 播放完后释放资源
    oscillator.onended = () => ctx.close();
  } catch {
    // 浏览器不支持或自动播放策略阻止，静默忽略
  }
}
