const bars = document.querySelector('#bars');
for (let i = 0; bars && i < 128; i++) {
  const bar = document.createElement('i');
  bar.style.height = `${4 + 95 * Math.abs(Math.sin(i*.108) * Math.cos(i*.72))}%`;
  bar.style.animationDelay = `${(i%16)*.04}s`;
  bars.append(bar);
}

const play = document.querySelector('#play');
let sound;
play.onclick = async () => {
  try {
    if (!sound) {
      sound = new AudioContext();
      const rate = sound.sampleRate;
      const buffer = sound.createBuffer(1, rate*4, rate);
      const samples = buffer.getChannelData(0);
      const notes = [110,165,220,330,98,147,196,294,87.31,131,175,262,98,147,247,294];
      for (let i=0; i<samples.length; i++) {
        const t = i/rate, beat = t%.5, step = t%.25;
        const tone = hz => Math.sin(2*Math.PI*hz*step);
        const note = notes[Math.floor(t*4)];
        samples[i] = .17*(tone(note)+.35*tone(note*2))*Math.sin(Math.PI*step*4)*Math.exp(-6*step)
          + .22*Math.sin(2*Math.PI*(54*beat+1-Math.exp(-45*beat)))*Math.exp(-18*beat);
      }
      const source = sound.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(sound.destination);
      source.start();
      await sound.resume();
    } else if (sound.state === 'running') await sound.suspend();
    else await sound.resume();
    const active = sound.state === 'running';
    document.body.classList.toggle('playing', active);
    play.textContent = active ? 'Pause demo loop' : 'Play demo loop';
  } catch { play.textContent = 'Retry audio'; }
};

const dialog = document.createElement('dialog');
dialog.setAttribute('aria-labelledby','booking');
dialog.innerHTML = `<h2 id="booking">Book a session</h2><label>Service<select><option>Production</option><option>Mixing</option><option>Mastering</option></select></label><p>Preview only. The booking form would open here with your selection.</p><form method="dialog"><button>Back to studio</button></form>`;
document.body.append(dialog);
for (const button of document.querySelectorAll('[data-book]')) {
  button.onclick = () => {
    if (bars) dialog.querySelector('select').value = button.textContent;
    dialog.showModal();
  };
}
