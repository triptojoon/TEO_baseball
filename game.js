'use strict';
// Baseball.py 를 브라우저용으로 옮긴 버전. 확률, 진루 규칙, 승패 조건은 원본과 같다.

const $ = id => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- 화면 ----------
const SPOTS = [[200, 302], [290, 220], [200, 130], [110, 220], [200, 302]]; // 홈, 1루, 2루, 3루, 홈

function log(text) {
  const p = document.createElement('p');
  p.textContent = text;
  $('log').append(p);
  $('log').scrollTop = $('log').scrollHeight;
}
async function delayPrint(text, delay = 600) {
  log(text);
  await sleep(delay);
}

/** 번호 선택지를 보여주고 클릭이나 숫자 키 입력을 기다린다. */
function ask(title, options) {
  return new Promise(resolve => {
    const box = $('choice');
    box.innerHTML = '<h2></h2>';
    box.firstChild.textContent = title;
    const done = n => {
      removeEventListener('keydown', onKey);
      box.innerHTML = '';
      resolve(n);
    };
    const onKey = e => {
      const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
      if (m && !e.repeat && +m[1] >= 1 && +m[1] <= options.length) done(+m[1]);
    };
    options.forEach(([name, desc], i) => {
      const b = document.createElement('button');
      const strong = document.createElement('b');
      strong.textContent = `${i + 1}. ${name}`;
      b.append(strong, desc);
      b.onclick = () => done(i + 1);
      box.append(b);
    });
    addEventListener('keydown', onKey);
  });
}

function makeRunner(spot) {
  const g = document.createElementNS(SVG, 'g');
  g.innerHTML = '<g transform="translate(0 -14)"><circle r="9" cy="-15" fill="#f3c9a0"/>' +
    '<path d="M-10 -17 a10 10 0 0 1 20 0 z" fill="#1d5fd1"/>' +
    '<rect x="-9" y="-6" width="18" height="21" rx="5" fill="#1d5fd1" stroke="#fff" stroke-width="1.5"/></g>';
  g.style.transform = `translate(${SPOTS[spot][0]}px, ${SPOTS[spot][1]}px)`;
  $('runners').append(g);
  return g;
}

/** 주자가 from에서 to까지 베이스를 차례로 밟고 달린다. 아웃이면 도착 후 사라진다. */
async function animateRun(from, to) {
  if (reduceMotion) return;
  const g = makeRunner(from);
  const frames = SPOTS.slice(from, to + 1).map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` }));
  await g.animate(frames, { duration: 420 * (to - from), fill: 'forwards' }).finished;
  g.remove();
}

async function animateBall(points, duration) {
  if (reduceMotion) return;
  const ball = $('ball');
  ball.setAttribute('visibility', 'visible');
  await ball.animate(points.map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })),
    { duration, easing: 'ease-out' }).finished;
  ball.setAttribute('visibility', 'hidden');
}

// ---------- 게임 규칙 ----------
class AdvancedBaseball {
  constructor() {
    this.runners = { 1: false, 2: false, 3: false };
    this.score = 0;
    this.outs = 0;
  }

  showField() {
    $('score').textContent = this.score;
    [...$('outs').children].forEach((lamp, i) => lamp.classList.toggle('on', i < this.outs));
    $('outs').setAttribute('aria-label', `아웃 ${this.outs}개`);
    $('runners').innerHTML = '';
    for (const b of [1, 2, 3]) {
      $('base' + b).classList.toggle('on', this.runners[b]);
      if (this.runners[b]) makeRunner(b);
    }
  }

  batterAction() {
    return ask('어떤 타격을 하시겠습니까?', [
      ['당겨치기', '왼쪽 정면 돌파! 성공하면 2루타'],
      ['밀어치기', '오른쪽으로 툭! 성공하면 1루타'],
    ]);
  }

  runDecision(base) {
    return ask(`${base}루 주자, 한 베이스 더 달리겠습니까?`, [
      ['안전하게 멈춘다', '주루 멈춤'],
      ['위험을 감수하고 더 달린다!', '추가 진루 시도'],
    ]);
  }

  /** 주자를 출발 베이스에서 빼고 달리는 모습을 보여준다. */
  async run(from, to) {
    if (from > 0) this.runners[from] = false;
    this.showField();
    await animateRun(from, to);
  }

  get over() { return this.outs >= 3 || this.score >= 2; }

  async playBall() {
    // 처음 시작할 때 1, 2루에 주자를 채워둔다
    this.runners[1] = this.runners[2] = true;
    this.showField();
    await delayPrint('⚾ 9회말 역전 찬스 게임을 시작합니다! ⚾');

    while (!this.over) {
      this.showField();
      const hitDirection = await this.batterAction();
      const pitchType = Math.random() < 0.5 ? 1 : 2; // 1: 직구, 2: 변화구

      log('투수가 공을 던졌습니다!');
      await animateBall([[200, 215], [200, 305]], 350);

      if (hitDirection === pitchType) {
        if (hitDirection === 1) {
          log('💥 깡!! 왼쪽 측면을 강타하는 강한 대형 안타!!! (2루타 감)');
          await Promise.all([animateBall([[200, 305], [75, 110]], 600), sleep(600)]);
        } else {
          log('✨ 툭! 오른쪽으로 부드럽게 밀어 친 안타! 코스가 좋습니다. (1루타 감)');
          await Promise.all([animateBall([[200, 305], [300, 135]], 600), sleep(600)]);
        }
        await this.processBaseRunning(hitDirection === 1 ? 2 : 1);
      } else {
        log('🔴 타이밍이 맞지 않아 내야 플라이 아웃됩니다!');
        await Promise.all([animateBall([[200, 305], [215, 60], [225, 190]], 600), sleep(600)]);
        this.outs++;
      }
    }

    this.showField();
    const won = this.score >= 2;
    log(won ? '🎉 역전 성공!!! 경기를 승리로 장식합니다! 🎉' : '❌ 쓰리아웃 패배... 경기가 종료되었습니다.');
    return won;
  }

  async processBaseRunning(hitType) {
    // 3루 주자
    if (this.runners[3]) {
      log('🏃 3루 주자는 여유롭게 홈인! 득점합니다.');
      await this.run(3, 4);
      this.score++;
      this.showField();
      if (this.over) return;
    }

    // 2루 주자
    if (this.runners[2]) {
      log('2루 주자가 3루를 돌았습니다!');
      if (await this.runDecision(2) === 2) {
        const safe = Math.random() > 0.3; // 70% 세이프
        await this.run(2, 4);
        if (safe) this.score++; else this.outs++;
        this.showField();
        await delayPrint(safe ? '🔥 슬라이딩!!! 세이프! 홈인 성공! 득점합니다.'
                              : '💀 아웃!!! 홈에서 포수 태그에 걸려 아웃당합니다!');
        if (this.over) return;
      } else {
        await this.run(2, 3);
        this.runners[3] = true;
        this.showField();
        await delayPrint('✋ 주자 멈춤! 안전하게 3루에 안착합니다.');
      }
    }

    // 1루 주자
    if (this.runners[1]) {
      if (hitType === 2) {
        log('1루 주자가 2루를 지나 3루로 뜁니다!');
        if (await this.runDecision(1) === 2) {
          const safe = Math.random() > 0.4; // 60% 세이프
          await this.run(1, 3);
          if (safe) this.runners[3] = true; else this.outs++;
          this.showField();
          await delayPrint(safe ? '✨ 간발의 차이로 3루 세이프!'
                                : '💀 과욕이었습니다! 3루에서 횡사(아웃)합니다.');
          if (this.over) return;
        } else {
          await this.run(1, 2);
          this.runners[2] = true;
          this.showField();
          await delayPrint('✋ 안전하게 2루에 멈춰 섭니다.');
        }
      } else {
        await this.run(1, 2);
        this.runners[2] = true;
      }
    }

    // 타자 주자
    await this.run(0, hitType);
    this.runners[hitType] = true;
    this.showField();
  }
}

let game, winStreak = 0;
(async () => {
  for (;;) {
    $('log').innerHTML = '';
    game = new AdvancedBaseball();
    const won = await game.playBall();
    winStreak = won ? winStreak + 1 : 0;
    // Teo Games 홈페이지 랭킹용: 연속 역전승
    if (won) dispatchEvent(new CustomEvent('teogames:score', { detail: { board: 'streak', value: winStreak } }));
    await ask(won ? (winStreak > 1 ? `승리! ${winStreak}연승 중` : '승리!') : '패배', [['다시 하기', '9회말 1, 2루 찬스부터 다시 시작']]);
  }
})();
