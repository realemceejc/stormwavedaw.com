/* STORMWAVE site: the page logic */
window.SWComponent = class Component extends DCLogic {
  constructor(props) { super(props); this.state = { page: 'home', genre: 'Drill', playing: '', step: -1, route: 'STORMWAVE', daw: 'FL Studio', theme: 'forgeGold', tscreen: 'song' }; this.timers = []; }
  componentWillUnmount() { this.timers.forEach(clearTimeout); }
  go(page) { this.setState({ page }); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} }
  goLegal(part) { this.setState({ page: 'legal' }); setTimeout(() => { try { const el = document.getElementById(part); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else window.scrollTo({ top: 0 }); } catch (e) {} }, 60); }
  notesOf(sym, minor) {
    const m = /^([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/.exec(sym);
    if (!m) return [0, 4, 7];
    const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    const deg = ['I','II','III','IV','V','VI','VII'].indexOf(m[2].toUpperCase());
    const root = scale[deg] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0);
    const up = m[2][0] === m[2][0].toUpperCase(); const s = m[3];
    let third = up ? 4 : 3, fifth = 7; const ext = [];
    if (s.indexOf('m7b5') >= 0) { third = 3; fifth = 6; ext.push(10); } else if (s.indexOf('o') === 0) { third = 3; fifth = 6; }
    if (s.indexOf('sus4') >= 0) third = 5; if (s.indexOf('sus2') >= 0) third = 2;
    if (s.indexOf('maj') >= 0) ext.push(11); else if (/(7|9|13)/.test(s) && s.indexOf('add') < 0 && s.indexOf('6/9') < 0 && s.indexOf('m7b5') < 0) ext.push(10);
    if (/9/.test(s) || /13/.test(s)) ext.push(14); if (/13/.test(s)) ext.push(21); if (s.indexOf('6') === 0) ext.push(9);
    return [root, root + third, root + fifth].concat(ext);
  }
  play(name, chords, minor) {
    this.timers.forEach(clearTimeout); this.timers = [];
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!this.ac) this.ac = new AC();
    const ac = this.ac; if (ac.state === 'suspended') ac.resume();
    const out = ac.createGain(); out.gain.value = 0.16;
    const delay = ac.createDelay(); delay.delayTime.value = 0.28; const fb = ac.createGain(); fb.gain.value = 0.28; const wet = ac.createGain(); wet.gain.value = 0.35;
    out.connect(ac.destination); out.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(ac.destination);
    const key = minor ? 9 : 0, len = 0.95, t0 = ac.currentTime + 0.05; const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
    chords.forEach((sym, i) => {
      const iv = this.notesOf(sym, minor); let r = (key + iv[0] + 120) % 12; if (r > 7) r -= 12; const at = t0 + i * len;
      const voice = (note, type, gain, detune, cut) => {
        const o = ac.createOscillator(); o.type = type; o.frequency.value = hz(note); o.detune.value = detune;
        const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut * 0.6, at); f.frequency.linearRampToValueAtTime(cut, at + 0.25);
        const g = ac.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.04); g.gain.setTargetAtTime(gain * 0.7, at + 0.1, 0.3); g.gain.setTargetAtTime(0, at + len - 0.08, 0.12);
        o.connect(f); f.connect(g); g.connect(out); o.start(at); o.stop(at + len + 0.6);
      };
      iv.forEach((x) => { const n = 60 + r + (x - iv[0]); voice(n, 'sawtooth', 0.12, -7, 2200); voice(n, 'sawtooth', 0.12, 7, 2200); });
      voice(48 + r, 'triangle', 0.5, 0, 900);
      this.timers.push(setTimeout(() => this.setState({ playing: name, step: i }), (at - ac.currentTime) * 1000));
    });
    this.timers.push(setTimeout(() => this.setState({ playing: '', step: -1 }), (t0 + chords.length * len - ac.currentTime) * 1000 + 300));
  }
  renderVals() {
    const S = this.state;
    const pill = (on, accent) => "font-family: 'Inter Tight', sans-serif; font-size: 15px; font-weight: " + (on ? 800 : 600) + "; padding: 11px 20px; min-height: 44px; border-radius: 999px; cursor: pointer; transition: all .25s; display: inline-flex; align-items: center; gap: 9px; " + (on ? 'background: ' + (accent || 'linear-gradient(180deg,#FFC66A,#FF8F1F)') + '; color: #1A1006; border: 1px solid transparent; box-shadow: 0 0 34px rgba(255,140,30,.35)' : 'background: rgba(243,234,219,.03); color: #F3EADB; border: 1px solid rgba(243,234,219,.2)');
    const pages = [['home','Home'],['create','Create'],['automation','Automation'],['mixer','Mixer & FX'],['work','Work like your DAW'],['plugins','Plugins'],['themes','Themes'],['pricing','Pricing']];
    const nav = pages.map(([id, label]) => ({ label, href: window.SW_ROUTES[id], on: S.page === id ? 'true' : 'false', go: () => this.go(id),
      style: "font-family: 'Inter Tight', sans-serif; font-size: 14.5px; font-weight: 600; padding: 10px 14px; min-height: 44px; border-radius: 999px; cursor: pointer; border: 0; transition: all .2s; " + (S.page === id ? 'background: rgba(255,181,74,.14); color: #FFD08A' : 'background: transparent; color: #BFB3A0') }));
    const B = (id) => id;
    const themes = [
      ['forgeGold','Forge Gold','#FFAC3A','/assets/9be5e56be25ffd0ae782c673e53cbad4.jpg'],['obsidianPlatinum','Obsidian & Platinum','#E6E9EE','/assets/938dc75d6d026dfafdaea0e751d448f1.jpg'],['midnightSapphire','Midnight Sapphire','#4F8DFF','/assets/dd615f27433dd47022cd60fb303a49da.jpg'],
      ['emeraldReserve','Emerald Reserve','#35D49A','/assets/eab8cf1737315def22b773b88a0cfa00.jpg'],['roseChampagne','Rosé Champagne','#F4B8A4','/assets/fdac8b452779d0cd97d3e904f540cca1.jpg'],['burgundyVelvet','Burgundy Velvet','#E0475F','/assets/e4495520f01736f75ce308d12b5aa016.jpg'],
      ['imperialAmethyst','Imperial Amethyst','#A884FF','/assets/591849924aca742b27f0f397d1d37daa.jpg'],['carbonCopper','Carbon & Copper','#E08A52','/assets/d9a45fe6ff326fbaa7d5876f39f3d552.jpg'],['arcticPearl','Arctic Pearl','#9FE6F5','/assets/2caf83132c9ad34c972de2b8f9d307a0.jpg'],
      ['blackOpal','Black Opal','#3FE0C8','/assets/36639ccba3c5f45382699e6e7a90e0d6.jpg'],['cognacLeather','Cognac Leather','#D99A4E','/assets/c12e2a4f34b5ee42c06576f09f2416c3.jpg'],['monacoTeal','Monaco Teal','#1FC8D8','/assets/7f276d096492ed6c46669ec7585a1123.jpg'],
      ['onyxCrimson','Onyx & Crimson','#FF3B4F','/assets/7138fdd3538294b5066ef3e3379dbfb9.jpg'],['limelightNoir','Limelight Noir','#C6F24A','/assets/bafabbca7601aad4b047d76650d0ec05.jpg']];
    const pickTheme = (id) => () => { this.setState({ theme: id, page: 'themes' }); if (S.page !== 'themes') { try { window.scrollTo({ top: 0 }); } catch (e) {} } };
    const dot = (c) => 'width: 12px; height: 12px; border-radius: 50%; flex: none; background: ' + c + '; box-shadow: 0 0 12px ' + c;
    const cur = themes.find((t) => t[0] === S.theme) || themes[0];
    const TI = {"arcticPearl":{"gen":"/assets/4b26450f8043ceb65817f0e928600572.jpg","key":"/assets/cb84bb903cf23af618a823fe59ca9776.jpg","master":"/assets/6f30d06ec41ed50d71c8a11839e2bb02.jpg","mixer":"/assets/0596637d85ff6f9e79cfe33d94f3491c.jpg","roll":"/assets/e1392418789588c31fd4edd6d13c4f95.jpg","song":"/assets/e7f0d0d2614c2cafdeab52e0554506b7.jpg"},"blackOpal":{"gen":"/assets/92062f5bb02f76f77e22e9d2676c3fc8.jpg","key":"/assets/deb5550112ed31364767b2747edac868.jpg","master":"/assets/9f1bf77787f956b8724aaed59acf60aa.jpg","mixer":"/assets/12bfab69da390c6750f845a1f97c4ab9.jpg","roll":"/assets/9ff3fe60a2c98c8705f6bc2280b88bd0.jpg","song":"/assets/89136f14cd21983ce002471216def3e8.jpg"},"burgundyVelvet":{"gen":"/assets/4b09efa10c71fc4584be44d5b1a0f5e0.jpg","key":"/assets/d32e714e8fa621d26b28039a64ce929d.jpg","master":"/assets/9f44b10a426d21b85983907c868b7061.jpg","mixer":"/assets/82ad781aa7e9e02d7a7f3c03f75588ac.jpg","roll":"/assets/f17d1655ceebb10592611cbb16f2c4dd.jpg","song":"/assets/654d7d1562ba72ba7f63d0191b8196b4.jpg"},"carbonCopper":{"gen":"/assets/a51509134ff0ef4d827d4f9e9093c285.jpg","key":"/assets/0cce645d0f8716a4efa7b1f0681720e3.jpg","master":"/assets/959da82dad4a33aa6f83fa1d6772ab69.jpg","mixer":"/assets/655d236270dc93047d83b4ec7f6465b1.jpg","roll":"/assets/cd2ce3ec4c789ea1b908dec985a7402b.jpg","song":"/assets/522e3e48b49b9338dd11c5d250d306c1.jpg"},"cognacLeather":{"gen":"/assets/f59af01bf9aadb02d7fa374d7043120a.jpg","key":"/assets/9fec61206b4656ce35d8e99a8ab8cf98.jpg","master":"/assets/56cebda6c44ec5fe567e98b92a93811d.jpg","mixer":"/assets/f0ca0be4c057cca6f47f57b4a93b420f.jpg","roll":"/assets/0965e23d7f070b5d560db1562acb03a0.jpg","song":"/assets/9b5c012aa72a359e24f4a794741bb2af.jpg"},"emeraldReserve":{"gen":"/assets/7d7e2c1f4a3c439e9d6e97fd186bb1fc.jpg","key":"/assets/0debfd078ad5ff0acd2fcff192886ceb.jpg","master":"/assets/52e947a1204a0e4a4cdc1f30cf283cfe.jpg","mixer":"/assets/b71aba940d48ae46c37dc574923c826e.jpg","roll":"/assets/bc562a1f2a2c80c08225cef8de916843.jpg","song":"/assets/2f094376361f5b024115db42d4ade742.jpg"},"forgeGold":{"gen":"/assets/70c956def4a37a648cd4bddaf4ccc6b8.jpg","key":"/assets/049f13c43b82e6d21a1ccd22df25079b.jpg","master":"/assets/bf9e012b7bb65fc8df66586398c16ab9.jpg","mixer":"/assets/f9d49d05e698518e7dbb319e9e3c4715.jpg","roll":"/assets/ba39bec61a5d6247b3f3ad013601d270.jpg","song":"/assets/44deb99fe218f1b37ab7ace1553bd54d.jpg"},"imperialAmethyst":{"gen":"/assets/48ff49d1c137cbb3170f4fad33facfd3.jpg","key":"/assets/d4124d9ca494a354a74fd71cd57e86bf.jpg","master":"/assets/91132a3d4cf38863232e8674dc788dbf.jpg","mixer":"/assets/631f0de1f59c9c09d4c55325b36cb1fa.jpg","roll":"/assets/a5677eb9655173bc6de29f899316e032.jpg","song":"/assets/418d1f0876d004d1cf5f21ccd0d07725.jpg"},"limelightNoir":{"gen":"/assets/a9e1c2c565d1ab10e912bbcb7afe6b36.jpg","key":"/assets/9257dac4297357fc474bcbf407d19ff9.jpg","master":"/assets/88cc43fe47e75f454184a056b7db03e3.jpg","mixer":"/assets/221bf7c3e3aa28e714304aff05adb257.jpg","roll":"/assets/4dbcaa81c6c068267d45e0a3a587393d.jpg","song":"/assets/d9a2c2c0024dcc6c0642b45b88437423.jpg"},"midnightSapphire":{"gen":"/assets/c99f742eee09b67cd1074b9493e53f38.jpg","key":"/assets/7bcf543d5272cbe47d5df1df93908727.jpg","master":"/assets/eccf9d3e8f04e504ad2f0fcdb04e4310.jpg","mixer":"/assets/4ffa5aabe369e8019e94cd631612801b.jpg","roll":"/assets/25613f1f2bf10a65667a664a42f2f7ac.jpg","song":"/assets/32ea04493b93cfe5d94b830f00ff9ee9.jpg"},"monacoTeal":{"gen":"/assets/5b80d39bbf09bbeb40e20f6cdc86f052.jpg","key":"/assets/e06e1f383706947e0ff9efa8ba57f73a.jpg","master":"/assets/72a619d8507a64050626035e2722059b.jpg","mixer":"/assets/c1071577f183a0c37b976635b156e406.jpg","roll":"/assets/74652a9881c8ce7f8cd0d1fc45af6e85.jpg","song":"/assets/fd7fb417f2d8cbd5f5654b756a1ebdb5.jpg"},"obsidianPlatinum":{"gen":"/assets/ed692e32f658978e26915fe309fcbf1e.jpg","key":"/assets/9949199cd3185563daadf73f17fb165a.jpg","master":"/assets/038e0582fcf5de9b51834fd9fcf5565f.jpg","mixer":"/assets/0249d464bf0bd2e878a88ef009e0fdb3.jpg","roll":"/assets/5f3599105d8343cfd3c036e7a0cc5f1e.jpg","song":"/assets/6c54bfaeb5a847aab8de1a2b50c9229e.jpg"},"onyxCrimson":{"gen":"/assets/e00dc29b5271fd6918f569ab94dddbcd.jpg","key":"/assets/791fed47633954830f18d514aba8c600.jpg","master":"/assets/1b6e0facad089e519f1d378e2fd813db.jpg","mixer":"/assets/f384378118417dbc68721a035ef06272.jpg","roll":"/assets/1ac821a784f294df969c5ddbcba88878.jpg","song":"/assets/29e21f6a6894b58fbbbe389d8002e79e.jpg"},"roseChampagne":{"gen":"/assets/617867ecf815598ef1616bc03374810c.jpg","key":"/assets/f5890a3481222dbd9c0b6596dd6070e2.jpg","master":"/assets/272789cd0170747db2ba45c20cdec5ef.jpg","mixer":"/assets/e9eba9cba65183507293ce9ac7af5d5d.jpg","roll":"/assets/62a2d99820d265116c9a8220de764f31.jpg","song":"/assets/0d9a2c526018ab56cf4c1cb1eee9fd31.jpg"}};
    const screens = [
      ['song','Song view','The song, playing','Clips, the playhead, automation lanes and the Moves panel all take the theme: its glow, its light on the edges and its own family of track colours.'],
      ['mixer','Mixer','The full Mixer','Meters, faders, the console knobs and the Master\'s live LUFS ring light up in the theme\'s colours. What you picked glows; the rest stays calm.'],
      ['gen','Generate','Generate, Ideas page','Every menu wears the theme: the four idea cards, the glowing notes, the stars, the big Keep it button.'],
      ['key','KEY menu','The KEY menu','The glowing keyboard, the twelve scale cards and the Use button, in the theme\'s light.'],
      ['roll','Piano roll','The piano roll','Notes, chord chips, the velocity strip and the playhead: the whole editor changes with it.'],
      ['master','FORGE MASTER','FORGE MASTER','Plug-in windows too: the big loudness dial, the knobs, the one-click buttons and the meters.']];
    const scr = screens.find((x) => x[0] === S.tscreen) || screens[0];
    const imgOf = (id, sc) => (TI[id] && TI[id][sc]) || (themes.find((t) => t[0] === id) || themes[0])[3];
    const screenTabs = screens.map(([id, label]) => ({ label, on: id === scr[0] ? 'true' : 'false', pick: () => this.setState({ tscreen: id }), style: pill(id === scr[0], cur[2]) }));
    const screenThumbs = screens.map(([id, label]) => ({ label, img: imgOf(cur[0], id), alt: label + ' in the ' + cur[1] + ' theme', pick: () => this.setState({ tscreen: id }),
      style: 'padding: 0; border-radius: 12px; overflow: hidden; cursor: pointer; font-family: inherit; background: #110E0B; transition: all .25s; border: 1px solid ' + (id === scr[0] ? cur[2] + '; box-shadow: 0 0 24px ' + cur[2] + '66' : 'rgba(243,234,219,.14)') }));
    const themeChanges = [['Its own glow','Play, the playhead and what you pick glow in the theme\'s colour, at the same brightness in every theme.'],
      ['Light on the edges','Lit edges and clip tops catch the theme\'s own pale light.'],['Track colours','A family of eight track colours made for each theme, easy to tell apart.'],
      ['The material','Each theme has its own backdrop behind the panels: carbon, velvet, pearl, leather.'],['Every menu','Generate, the KEY menu, Add a track, the sound chooser: all in the theme.'],
      ['Plug-in windows','FORGE MASTER, FORGE VOX and FORGE BASS follow it too.']].map(([t, d]) => ({ t, d, bar: 'width: 38px; height: 4px; border-radius: 4px; background: ' + cur[2] + '; box-shadow: 0 0 14px ' + cur[2] }));
    const themeChips = themes.map(([id, name, c]) => ({ name, on: id === S.theme ? 'true' : 'false', pick: pickTheme(id), dot: dot(id === S.theme ? '#1A1006' : c), style: pill(id === S.theme, c) }));
    const themeGrid = themes.map(([id, name, c]) => ({ name, img: imgOf(id, scr[0]), alt: scr[1] + ' in the ' + name + ' theme', pick: pickTheme(id), dot: dot(c) }));
    const themeStrip = themeGrid.slice(0, 8);
    const tiles = [
      ['01','Generate','Chords, 808s and melodies written for your genre and mood, straight into your song. Four ideas at a time.','/assets/783b23efb02a882ce2dba5009404cbf9.jpg','50% 30%','create'],
      ['02','Moves','100+ build-ups, drops, vocal throws and tape stops. Drag one onto a track and the song lifts.','/assets/ecf41d6ab6f32f8655a63b4ec1012d7c.jpg','40% 35%','automation'],
      ['03','Forge Bass','808s that follow your kick and slide like the real thing. Sub, high bass and Pair it.','/assets/6aacb8be4dde283c4419273f7f58ac21.jpg','50% 80%','create'],
      ['04','Two mixers + FX','A docked mixer and a full console, stock FX, FORGE MASTER, FORGE VOX and your VST3 and AU plug-ins.','/assets/bc5f8fd411196137e1e401ca3b7dd594.png','50% 50%','mixer'],
      ['05','Instant','A 32-sample buffer, 19 ms from key to sound, a latency counter always on screen, built for 120 fps.','/assets/46436a60f66da89d0154742977d253f5.jpg','60% 50%','mixer'],
      ['06','Work like your DAW','FL, Ableton, Logic or Pro Tools: your keys, your mouse, your layout and your mixer.','/assets/dbee933deb06402ed7bf1b9612bcb081.jpg','50% 20%','work']
    ].map(([n, title, text, img, pos, page]) => ({ n, title, text, img, pos, go: () => this.go(page) }));
    const lib = {
      'Trap': [['Trapsoul','ROMANTIC','i7 VImaj7 III VII',1],['Heartless','SAD','i VI iv V',1],['Graveyard','DARK','i i VI bII',1],['Pluggnb glow','HAPPY','IVmaj7 iii7 vi7 Imaj7',0]],
      'Drill': [['Phrygian','DARK','i bII i i',1],['Brooklyn','DARK','i VI bII V',1],['Slide on em','HYPE','i bII VI V',1],['Pain drill','SAD','i VI III V',1]],
      'R&B': [['Good morning','HAPPY','Imaj9 vi9 ii9 V13',0],['Candles','ROMANTIC','ii9 V13 iii7 vi9',0],['Toxic love','DARK','i9 VImaj7 iv9 V',1],['Pillow','DREAMY','IVmaj9 Imaj9 IVmaj9 Imaj9',0]],
      'Afrobeats': [['Afro sunshine','HAPPY','ii7 V7 Imaj7 vi7',0],['Amapiano deep','DREAMY','i9 v7 VImaj7 IIImaj7',1],['Gbedu','HYPE','i VI VII i',1],['Afro love','ROMANTIC','Imaj7 vi7 ii7 V7',0]],
      'Phonk': [['Drift king','HYPE','i VI III VII',1],['Cowbell','HYPE','i i bII i',1],['Tape deck','DARK','i bII i bII',1],['Tokyo rain','SAD','i7 VImaj7 III VII',1]],
      'House': [['Disco house','HAPPY','ii7 V7 Imaj7 vi7',0],['Deep float','DREAMY','i9 VImaj9 iv9 v9',1],['Peak time','HYPE','i VI III VII',1],['Minor stab','CHILL','i9 iv9 i9 iv9',1]]
    };
    const genres = Object.keys(lib).map((name) => ({ name, on: name === S.genre ? 'true' : 'false', style: pill(name === S.genre), pick: () => this.setState({ genre: name }) }));
    const progs = lib[S.genre].map(([name, mood, chords, minor]) => {
      const live = S.playing === name; const list = chords.split(' ');
      return { name, mood, label: 'Play ' + name, play: () => this.play(name, list, !!minor),
        boxStyle: 'background: #0B0907; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 16px; transition: all .3s; border: 1px solid ' + (live ? 'rgba(255,181,74,.7); box-shadow: 0 0 50px rgba(255,140,30,.22)' : 'rgba(243,234,219,.08)'),
        btnStyle: 'flex: none; width: 46px; height: 46px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all .25s; ' + (live ? 'background: #FFB54A; color: #1A1006; border: 1px solid #FFB54A; box-shadow: 0 0 26px rgba(255,160,50,.7)' : 'background: rgba(255,181,74,.1); color: #FFD08A; border: 1px solid rgba(255,181,74,.45)'),
        cells: list.map((c, i) => ({ label: c, style: "border-radius: 10px; padding: 13px 4px; text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 14px; font-weight: 700; transition: all .2s; " + (live && S.step === i ? 'background: #FFB54A; color: #1A1006; border: 1px solid #FFD08A; box-shadow: 0 0 28px rgba(255,160,50,.75)' : 'background: rgba(255,181,74,.08); color: #FFD08A; border: 1px solid rgba(255,181,74,.28)') })) };
    });
    const routes = {
      'STORMWAVE': ['/assets/bc5f8fd411196137e1e401ca3b7dd594.png','STORMWAVE’s own mixer','Simple by default',['Every track plays to the Master. Nothing to set up.','Group tracks into a bus in one click, or make copies to process in parallel.','Two shared sends, Reverb and Echo, filtered and ducked under the dry sound so they never muddy the mix.','Drag an effect or a whole chain from one strip to any other track. Pick several tracks and drop once to copy to all of them.']],
      'FL Studio': ['/assets/7a8975626e369699b2b356a66db34bdf.jpg','STORMWAVE’s mixer working like FL Studio','FL Studio routing',['Every strip gets a numbered INSERT, like FL’s mixer.','Pick an insert and a lit arrow shows where it plays; dim arrows show what plays into it.','F9 opens the Mixer in its own window, and closes it.']],
      'Ableton Live': ['/assets/4fcd74962a8b0c43d7b39ad56ac9b90f.jpg','STORMWAVE’s mixer working like Ableton Live','Ableton Live routing',['Each strip shows To Master, send knobs A and B, pan, then M, S and FX.','Return strips A REVERB and B ECHO after the tracks: how many tracks send there, and a fader for how much comes back.','Drag a send knob up, Shift for fine, double-click to switch it off.']],
      'Logic Pro': ['/assets/3f923aafd79eca156b04a11e877c8969.jpg','STORMWAVE’s mixer working like Logic Pro','Logic Pro routing',['Channel strips in Logic’s order: AUDIO FX at the top, then SENDS, then the output (Stereo Out or a bus).','Pan, the level and the fader below, with the name on a plate of the track’s colour at the bottom.','AUX 1 REVERB and AUX 2 ECHO strips for the returns.']],
      'Pro Tools': ['/assets/fe6680f3c8daa54a2694e326cb42a033.jpg','STORMWAVE’s mixer working like Pro Tools','Pro Tools routing',['INSERTS A–E and SENDS A–E on every strip, like the Mix window.','I/O shows where each track plays; send a is Reverb, send b is Echo.','REVERB AUX and ECHO AUX strips for the returns; Cmd+= opens the Mix window.']]
    };
    const routeTabs = Object.keys(routes).map((name) => ({ name, on: name === S.route ? 'true' : 'false', style: pill(name === S.route), pick: () => this.setState({ route: name }) }));
    const rt = routes[S.route]; const route = { img: rt[0], alt: rt[1], title: rt[2], points: rt[3] };
    const daws = {
      'FL Studio': ['/assets/dbee933deb06402ed7bf1b9612bcb081.jpg','STORMWAVE working like FL Studio: Playlist and Channel rack tabs, PAT and SONG', [
        ['NAMES', ['The Song view becomes the Playlist; Beat Maker becomes the Channel rack.','PAT / SONG switch on the editor bar: L flips it.']],
        ['SONG VIEW MOUSE', ['Click an empty spot to paint the clip you used last on that track.','Right-click deletes; right-drag deletes every clip it passes.','Shift-drag copies, Alt drags off the grid, Cmd+right-drag zooms into a box.']],
        ['PIANO ROLL', ['Cmd-drag draws a box, Cmd-click picks a note.','Right-click deletes notes; Cmd+Up/Down moves an octave.','Cmd+B duplicates; paste lands at the first bar on screen.']],
        ['WHEEL', ['Cmd + wheel zooms, Alt + wheel changes track height.']],
        ['LAYOUT', ['Browser on the left, FL style. F9 opens the Mixer in its own window.']],
        ['MIXER', ['Numbered INSERTS with route arrows showing where each one plays.']] ]],
      'Ableton Live': ['/assets/4fcd74962a8b0c43d7b39ad56ac9b90f.jpg','STORMWAVE working like Ableton Live: send knobs and return strips', [
        ['NAMES', ['Arrangement and Clip, like Live.']],
        ['SONG VIEW MOUSE', ['Move a clip by its title bar; drag in its body to select time, which loops.','Click an empty spot to move the insert marker.','Option-drag copies, Cmd drags off the grid.']],
        ['TRANSPORT', ['Shift+Space plays on from where it stopped. Cmd+4 snaps on and off.']],
        ['PIANO ROLL', ['Drag on empty space draws a box; double-click adds a note.','Cmd+U quantizes; Cmd+Shift+U opens the options.']],
        ['TRACKS', ['A pan knob on every track header, like Live’s mixer in the arrangement.']],
        ['MIXER', ['Send knobs A and B, and A REVERB / B ECHO return strips.']] ]],
      'Logic Pro': ['/assets/a20507d88bbc75572e0e6837beee75fc.jpg','STORMWAVE working like Logic Pro: every key in Logic’s set', [
        ['NAMES', ['Tracks, Piano Roll, regions and cycle, like Logic.']],
        ['INSPECTOR', ['Press I for the Inspector: the track’s sound, output, volume, pan, mute, solo and effects in one column.']],
        ['SONG VIEW MOUSE', ['Option-drag copies, Ctrl drags off the grid, Ctrl+Option drag zooms in.']],
        ['PIANO ROLL', ['Plain drag draws a box; Cmd-click adds a note (the Pencil).','Q quantizes; Option+Shift+Up/Down moves an octave.']],
        ['WHEEL', ['Shift+Option + wheel zooms, Option + wheel changes height.']],
        ['MIXER', ['Logic’s channel strip order: Audio FX, Sends, output, then the name plate.']] ]],
      'Pro Tools': ['/assets/bd4112c245a5f9d09e5be6f98a73fc66.jpg','STORMWAVE working like Pro Tools: Edit, MIDI Editor and Mix, panel on the right', [
        ['NAMES', ['Edit, MIDI Editor and Mix, like Pro Tools.']],
        ['SMART TOOL', ['A clip’s top half selects time (it loops); the bottom half moves it; the ends trim.']],
        ['MODES & ZOOM', ['Grid with F4, Slip with F2. R and T zoom out and in.']],
        ['LAYOUT', ['The Moves and Sounds panel moves to the right, where the Clip List lives.']],
        ['WHEEL', ['Option + wheel zooms, Cmd + wheel makes tracks taller.']],
        ['MIXER', ['Cmd+= opens the Mix window: Inserts A–E, Sends A–E and I/O.']] ]]
    };
    const dawTabs = Object.keys(daws).map((name) => ({ name, on: name === S.daw ? 'true' : 'false', style: pill(name === S.daw), pick: () => this.setState({ daw: name }) }));
    const d = daws[S.daw]; const daw = { name: S.daw, img: d[0], alt: d[1], groups: d[2].map(([title, items]) => ({ title, items })) };
    const ledColour = ['#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#3DF5A0','#FFB54A','#FFB54A','#FFB54A','#FFB54A','#FFB54A','#FF5C6A','#FF5C6A','#FF5C6A'];
    const led = (avg, peak) => ledColour.map((c, i) => 'flex: 1; border-radius: 2px; background: ' + (i < avg ? '#A884FF' : i === peak ? 'rgba(168,132,255,.55)' : 'rgba(243,234,219,.07)') + (i < avg ? '; box-shadow: 0 0 8px rgba(168,132,255,.5)' : ''));
    const autoDeep = [
      ['MOVES ARE CLIPS', 'One block, up to eight lanes', 'Drop a Move and every lane it needs goes on at once, grouped. On the track\'s Moves strip it shows as one clip with its name and how many lanes it drives. Open it to shape any lane on its own.'],
      ['MOVE IT', 'Drag all seven lanes together', 'Pick the clip up and every lane moves with it, in time. Hold Option to drag a copy. Drag it onto another track and the whole move goes there, same bar.'],
      ['STRETCH IT', 'Resize, and it stays in proportion', 'Pull either edge and every lane stretches or squeezes together, so the riser still ends on the drop. Twice as long and Half as long are one click away.'],
      ['LANDS ON THE LINE', 'Build-ups end on the drop', 'Drop a Move on a section line and it lands where it should: build-ups and exits run into the line and end on it, drops and intros start on it.'],
      ['CHANGE THE EFFECT', 'Same shape, different sound', 'Any block or lane can be moved to another effect and keeps its shape: a filter sweep becomes a reverb throw, or any knob of any FORGE effect, an EQ band, a compressor threshold, a delay feedback.'],
      ['YOUR PLUG-INS TOO', 'Third-party automation', 'Your VST3 and AU plug-ins automate like everything else: effects in the rack and plug-in instruments, every parameter on its own lane (Serum: Cutoff), recorded by moving it and played back as the song plays.'],
      ['MAKE YOUR OWN', 'Your lanes, one clip', 'Ride five or seven knobs yourself, then Make a Move: every lane with moves in those bars becomes one clip on the Moves strip, ready to drag, stretch and copy like the built-in ones.'],
      ['INSIDE THE CLIP', 'Change, add or take out a lane', 'Right-click a Move to swap the effect one of its lanes drives, add a new lane to it, or take one out, without breaking it apart.'],
      ['YOURS', 'Save a Move, use it in any song', 'Save a whole Move, plug-in lanes and all, to Yours. Drop it on any track in any song: plug-in lanes land on the same plug-in, and it tells you if a track is missing one.'],
      ['ONE UNDO', 'Take it all back', 'Dropping, moving, stretching or deleting a Move is one step: one undo puts every lane back the way it was.']
    ].map(([k, t, d]) => ({ k, t, d }));
    const autoModes = [
      ['Off', 'The lanes stay quiet: the track plays at its fader and knobs.'],
      ['Read', 'The lanes play back. Moving a control takes over only while you hold it.'],
      ['Live', 'Click any knob, fader or plug-in control and its lane opens on the track, armed and glowing, before you move it. Hold it while the song plays to write it, or draw it stopped.'],
      ['Touch', 'Writes while you hold a control. Let go and the lane plays again from there.'],
      ['Latch', 'Writes from your first touch of a control until you stop the song.'],
      ['Write', 'Writes from the moment you press play, over what was there: every lane you\'re looking at follows its control.']
    ].map(([n, d]) => ({ n, d }));
    const beatSteps = [
      ['Turned down for your voice', 'The beat comes down so its peaks sit at -6 dB, and it tells you by how much. Room on top: your vocal never clips.'],
      ['Tempo, key and bars', 'The song takes the beat\'s tempo and key, and its bars line up with the grid. The beat is never stretched.'],
      ['Vocal tracks, armed', 'A Lead Vocal and an Ad-libs track are made, each with its vocal chain, the lead armed with Low Latency on. Press record.'],
      ['The beat makes room', 'It dips a little where a voice lives, only while you sing, so every word cuts through.'],
      ['A safety net on the master', 'A limiter goes on the master, so nothing you add can clip the song.'],
      ['It hears problems too', 'A clipped rip, too much bass or a low-quality copy: it tells you in plain words, with a Fix it button.']
    ].map(([t, d]) => ({ t, d }));
    const killers = [
      ['AUTOMATION AS CLIPS', 'Seven lanes, one drag', 'Build-ups, drops and throws that drive up to eight lanes at once, as one clip you drag, stretch and copy. Make your own from your own lanes.'],
      ['LIVE AUTOMATION', 'Click a knob, it\'s armed', 'Click any knob, fader or plug-in control and its lane opens, glowing, before you move it. Hold it while the song plays to write it.'],
      ['ASK STORMWAVE', 'Say it, it\'s done', '"Put reverb on the vocals", "turn the drums up and mute the 808", "how do I sidechain?". It runs on your Mac: no subscription, nothing you type leaves it.'],
      ['GAIN STAGING', 'Levels like an engineer', 'Every track set to hit its effects at the right level, and every fader at a starting point for your genre, with room left for mastering.'],
      ['HOOK FINDER', 'Finds your catchiest bars', 'It listens to the whole song, lights up the hook, and tells you if it comes back too late or not enough, with a button that fixes it.'],
      ['ONE-TAP SOUNDS', 'Sound pro in a tap', 'Vocals: Sound pro, Up front, Big hook, Radio. Drums: Punchy, Hard, Dusty. 808: Deep, Gritty, Warm. A whole chain in one tap, for your genre.'],
      ['TAKES & COMPING', 'Keep every take', 'Record round a loop and every pass is a take. Swipe the best words from each into one perfect comp. Nothing is ever lost.'],
      ['WORK LIKE YOUR DAW', 'Your keys, day one', 'FL Studio, Ableton Live, Logic Pro or Pro Tools: their keys, mouse, names, layout and mixer. Nothing new to learn.']
    ].map(([k, t, d]) => ({ k, t, d }));
    const seats = Array.from({ length: 20 }, (_, i) => ({ i }));
    // ---- the FORGE suite (Plugins page) ----
    const PL = [
      ['flip','FORGE FLIP','Sampler','/assets/1910227229199055b9745a0f78461589.jpg','#FE27EC','NEW · 1.0.7',
       'Flip any sample.',
       'Drop a loop in, or drag one from your Sounds, and Auto Chop puts its 16 best hits on pads, each in its own colour, spread across the whole sample. Play them from your keys or a controller.',
       ['Pitch, filter, reverse, loop or shape any chop, with choke groups','Play the whole flip through an SP-1200, MPC60, S950 or Tape','FLIP IT looks in one tap: Dusty Soul, Lo-fi Tape, Dark Trap Flip and more','Re-Flip: new rhythms from your chops, lined up with your kick','Key Match tunes every chop to your song, and black-key tricks stutter, reverse, half-speed or tape-stop as it plays'],
       'FORGE FLIP: a loop chopped into 16 colour-coded slices, the pads, the slice editor and the Re-Flip generator'],
      ['master','FORGE MASTER','Mastering','/assets/c67b280799c5297fd6951bf22346ac24.jpg','#C9D3E2','',
       'Finish your song with one big dial.',
       'Louder, tighter, fuller and brighter from a single dial on your master. Aim it at streaming or club loudness and watch the LUFS land where you want it.',
       ['One click: Auto Master, More Punch, Fix Low End, Tame Harsh, More Air, Club Ready','Sounds: Clean, Warm, Punch, Bright, Club, Vintage, Wide and Smash','Shape it, then finish it loud, with ceiling and mono bass','Live loudness in LUFS as your song plays'],
       'FORGE MASTER on the master: the big MASTER dial, one-click buttons and a live LUFS reading'],
      ['vox','FORGE VOX','Vocal chain','/assets/e749ed0d419272b1fd8979f772d970ed.jpg','#FF8FB1','',
       'One knob for every job on a vocal.',
       'Clean, Comp, De-ess, Air and Space make it sit; Formant, Octave, Double and Grit make it yours. Pick your style and it sets itself up for your genre.',
       ['Styles: Rap, Melodic, Drill, Pop, R&B, Rock and more','One click: Radio Ready, Hook Stack, Ad-lib Throws, Telephone, Whisper, Dark Trap, Angelic, Drill Grit','Listen & set it up hears your voice and dials it in','Auto gain keeps the level steady while you tweak'],
       'FORGE VOX on a lead vocal: styles, one-click looks and a knob for every job'],
      ['pitch','FORGE PITCH','Vocal tuning','/assets/96988d4af601d65ca37794a26179be66.jpg','#00DCFF','',
       'Tunes your vocal as it plays.',
       'Locked to your song’s key: natural and a little human, or the hard robotic jump. It follows the key you set, and it’s never an octave off.',
       ['Natural, Tight Pop, Melodic Rap, Smooth R&B, Hard Tune, Backing Vocals or Only Fix Bad Notes','Speed, Humanise, Formant and Mix, with wobble and slides kept','See what you sang against what plays, live','Best quality or low latency for recording'],
       'FORGE PITCH tuning a vocal to F minor: presets, the Speed, Humanise, Formant and Mix dials and the live pitch view'],
      ['bass','FORGE BASS','Instrument','/assets/abcf880d48c1c7a9e6f63d15a517e741.jpg','#A97CFF','',
       'Every bass you need.',
       '808s, drill slides, R&B, reese, wobbles and growls. Drag the shape of the drop, then one click to make it harder, longer or yours.',
       ['Draw the slide: drag the pitch dive right on the curve','Follow my kick: the 808 lines up with your drums','Pair it with a high bass, or ask for a new idea','Punch and Tail dials for that last bit of weight'],
       'FORGE BASS: the 808 line in the piano roll and the dive curve with Punch and Tail'],
      ['hits','FORGE HITS','Drum machine','/assets/5c19a11e2d5631332214b27a9ee5ae1f.jpg','#3DE0FF','',
       'Your own drum machine.',
       'Drag your sounds onto 16 pads and play them with a click, your keys or your MIDI keyboard. The Beat Maker plays the same kit.',
       ['Kick, snare, clap, hats, toms and percussion pads ready to fill','Browse sounds for each pad, or drop your own','Tune, level and play any pad backwards'],
       'FORGE HITS: 16 drum pads and the sound list for the kick'],
      ['nova','NOVA','Synth','/assets/4983e106e1aafd6367e60e48dda7aa13.jpg','#FF26E6','',
       'Our flagship synth.',
       'Shape any sound on the track you’re on, from its oscillators to its effects, or just pick a sound and play.',
       ['Three wavetable oscillators with warp, unison and detune','Two filters, envelopes and LFOs you can draw','Macros: drag M1 to M4 onto any knob','Built-in effects: Hyper, Chorus, Phaser, Distortion, Delay, Reverb and more'],
       'NOVA: three oscillators, filters, envelopes, LFOs, macros and effects'],
      ['riser','FORGE RISER','Effect','/assets/2084b38d482df676906506e320a7f435.jpg','#6FE3FF','',
       'Risers made from your own sound.',
       'Reverse swells, reverse reverb and stutters built from the sound itself, following the words. Turn the knob, listen, put it in or drag it out.',
       ['On every word or hit, or just the ones you want','Colours: Tape, Crush, Sweep, Wash, Shimmer, Pitch up','Lands on its own track under the vocal'],
       'FORGE RISER: a vocal swell building into the word, with the SIZE knob and colours'],
      ['choir','FORGE CHOIR','Effect','/assets/826fb741de78c1aeae940b1bfae2f96c.jpg','#B06EFF','',
       'One voice into a whole choir.',
       'Real doubles and harmonies: stacks that sound sung, not copied. Pick a choir, make it, then drag the singers where you want them.',
       ['From a few doubles up to a huge 80-voice choir','Nearer is louder and drier, further back sits in the hall','Hold the chords, or have it sing with you','Mute or solo sopranos, altos, tenors and basses'],
       'FORGE CHOIR: sopranos, altos, tenors and basses on a stage around your voice'],
      ['breed','FORGE BREED','Sound maker','/assets/337d2aab3e20823ea8482c63ce73a44b.jpg','#8EF07A','',
       'Two sounds in, eight new ones out.',
       'Brand new sounds bred from both parents. Keep the best, ask for more like it, and drag them straight into your song.',
       ['Make them drums, kicks, snares, 808s, risers or textures','Close to the parents, or wild','A or B: hear where each one came from'],
       'FORGE BREED: two parent sounds and eight new sounds bred from them'],
      ['cleanslate','CLEAN SLATE','Mix tool','/assets/06f00f4a1d856d8f95f115d3f1ac1913.jpg','#3DFFA0','',
       'Start the mix fresh.',
       'A copy of your song with every effect off and every track levelled, so you can mix from a clean start without losing the original.',
       ['Every FORGE tool sits in one place: the FORGE page','One click opens any of them'],
       'The FORGE page: every FORGE tool, instrument and mix tool in one place']];
    const plugins = PL.map(([id, name, kind, img, col, badge, line, text, points, alt], i) => ({
      id: 'p-' + id, name, kind, line, text, points, alt, img, isNew: !!badge, newText: badge,
      row: 'display: flex; flex-wrap: wrap; gap: 48px; align-items: center; ' + (i % 2 ? 'flex-direction: row-reverse' : ''),
      glow: 'position: absolute; inset: -40px; background: radial-gradient(closest-side, ' + col + '40, transparent); filter: blur(10px); pointer-events: none',
      imgStyle: 'position: relative; display: block; width: 100%; height: auto; border-radius: 18px; border: 1px solid ' + col + '55; box-shadow: 0 30px 90px rgba(0,0,0,.6), 0 0 60px ' + col + '22',
      kindStyle: "font-family: 'JetBrains Mono', monospace; font-size: 13px; letter-spacing: .3em; text-transform: uppercase; color: " + col,
      nameStyle: "margin: 0; font-family: 'Archivo', sans-serif; font-stretch: 125%; font-weight: 900; text-transform: uppercase; font-size: clamp(36px, 4.4vw, 70px); line-height: .9; letter-spacing: -.02em; " + (id === 'flip' ? 'background: linear-gradient(90deg,#05D0FE,#8A4DFF,#FE27EC,#FC8A17,#FFD21F); -webkit-background-clip: text; background-clip: text; color: transparent' : 'color: ' + col + '; text-shadow: 0 0 40px ' + col + '55'),
      dot: 'flex: none; width: 8px; height: 8px; margin-top: 8px; border-radius: 50%; background: ' + col + '; box-shadow: 0 0 12px ' + col }));
    const plugChips = PL.map(([id, name, , , col]) => ({ name, href: '#p-' + id,
      style: "font-family: 'Inter Tight', sans-serif; font-size: 14px; font-weight: 700; padding: 10px 16px; min-height: 44px; display: inline-flex; align-items: center; border-radius: 999px; text-decoration: none; color: " + col + '; background: rgba(8,7,6,.6); border: 1px solid ' + col + '66' }));
    const U = [
      ['1.0.16','14 Dec 2026','Record anything, and your plug-ins one drag away', true, [['Record anything:','your Mac\u2019s sound or one app\u2019s, straight onto a track, with no setup.'],['Send to FORGE FLIP:','any clip, as you trimmed it, chopped onto 16 pads in one click.'],['Plug-ins in the Browser:','drag instruments and effects straight onto tracks; your instrument sits first in the chain.'],['And more:','a rebuilt clip editor, width on every strip, a taller mixer and smoother browsing. See everything at stormwavedaw.com/whats-new.']]],
      ['1.0.9','Dec 2026','Your plug-ins, like a big studio', false, [['Automate any knob:','on Serum, Vital and the rest, however many they have, and synths move smoothly on their lanes.'],['On/Off, Presets and Automate:','right on every plug-in\u2019s window, with presets of your own for any track.'],['Sidechain everything:','instruments too (a vocoder hears your vocal), and the Gate opens on the kick.'],['Neon FORGE plug-ins and FLIP:','MASTER, VOX and the rest glow like FLIP, and loops drag straight into FLIP.']]],
      ['1.0.7','Dec 2026','FORGE FLIP and Neon Spectrum', false, [['FORGE FLIP:','the sampler for flipping samples, with Machine, FLIP IT, Re-Flip, Key Match and tricks.'],['Neon Spectrum:','the rainbow neon theme, deeper and brighter, with glass clips and glowing waveforms.']]],
      ['1.0.3','Dec 2026','Automation Moves', false, [['Automation Moves:','group up to 7 lanes into one clip you drag, stretch and reuse.'],['Your plug-ins automate too:','Serum, Vital and the rest record and play automation like our own.']]]];
    const updates = U.map(([ver, when, title, latest, items]) => ({ ver: 'STORMWAVE ' + ver, when, title, items,
      verStyle: "font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; letter-spacing: .2em; color: " + (latest ? '#FFB54A' : '#BFB3A0'),
      card: 'border-radius: 22px; padding: 28px; display: flex; flex-direction: column; gap: 14px; background: ' + (latest ? 'linear-gradient(180deg, rgba(255,181,74,.1), #110E0B)' : '#110E0B') + '; border: 1px solid ' + (latest ? 'rgba(255,181,74,.45)' : 'rgba(243,234,219,.1)') }));
    return {
      nav, tiles, beatSteps, killers, autoDeep, autoModes, themeStrip, themeChips, themeGrid, genres, progs, routeTabs, route, dawTabs, daw, seats,
      ledL: led(14, 17), ledR: led(13, 16),
      themeImg: imgOf(cur[0], scr[0]), themeAlt: scr[1] + ' in the ' + cur[1] + ' theme', themeName: cur[1].toUpperCase(),
      screenTabs, screenThumbs, themeChanges, screenTitle: scr[2] + ' in ' + cur[1], screenLine: scr[3], screenUpper: scr[1].toUpperCase(),
      themeEdge: 'linear-gradient(180deg, ' + cur[2] + ', rgba(255,255,255,.04) 50%)',
      themeGlow: 'position: absolute; left: 50%; top: 40px; width: 1200px; height: 700px; transform: translateX(-50%); background: radial-gradient(closest-side, ' + cur[2] + '33, transparent); transition: background .6s',
      themeWord: 'color: ' + cur[2] + '; text-shadow: 0 0 50px ' + cur[2] + '88',
      isHome: S.page === 'home', isCreate: S.page === 'create', isAutomation: S.page === 'automation', isMixer: S.page === 'mixer', isWork: S.page === 'work', isThemes: S.page === 'themes', isPricing: S.page === 'pricing', isLegal: S.page === 'legal', isPlugins: S.page === 'plugins',
      plugins, plugChips, updates, goPlugins: () => this.go('plugins'), goMixer: () => this.go('mixer'),
      goHome: () => this.go('home'), goCreate: () => this.go('create'), goThemes: () => this.go('themes'), goPricing: () => this.go('pricing'),
      // the store (Polar): Founders A$99 now; then Christmas …IiHJMhph1dzuiMvlFhAcUfcfbtzpa0CPjZc7N030vDv, then full A$399 …QN8ICKqPSayd8CUrGa00laBbMULeMvI1qDG5T0OS6ud
      buyUrl: 'https://buy.polar.sh/polar_cl_6engTQubEOwzdQNPFMZBQ5XWI2ahP7KWORk912PUoLs',
      hubUrl: 'https://updates.stormforgeentertainment.com/stormwave/download/STORMWAVE-Hub.pkg',
      // the free 30-day trial (Polar: "STORMWAVE Free Trial (30 days)", trial key SWTRIAL-, 1 Mac, + the installer)
      trialUrl: 'https://buy.polar.sh/polar_cl_vZXXvBLwttBZL1YrP8EaHr42IYGBYm6ShB1QB1S1QCU',
      goHelp: () => this.goLegal('sw-help'), goRefunds: () => this.goLegal('sw-refunds'), goPrivacy: () => this.goLegal('sw-privacy'), goTerms: () => this.goLegal('sw-terms')
    };
  }
}
