(function (root, factory) {
  const data = typeof module === 'object' && module.exports
    ? require('./data.js')
    : root.AMAGUMO_DATA;
  const logic = factory(data);
  if (typeof module === 'object' && module.exports) module.exports = logic;
  root.AMAGUMO_LOGIC = logic;
})(typeof self !== 'undefined' ? self : this, function (data) {
  'use strict';

  const agentsByName = Object.fromEntries(data.agents.map(a => [a.name, a]));
  const mapsByName = Object.fromEntries(data.maps.map(m => [m.name, m]));

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function average(values) { return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0; }
  function rankIndex(rank) { return Math.max(0, data.ranks.indexOf(rank)); }
  function rankBand(rank) {
    const i = rankIndex(rank);
    if (i <= 5) return 'low';
    if (i <= 14) return 'mid';
    return 'high';
  }
  function grade(score) {
    if (score >= 86) return 'S';
    if (score >= 76) return 'A';
    if (score >= 64) return 'B';
    if (score >= 52) return 'C';
    return 'D';
  }
  function roleCounts(names) {
    const counts = { Duelist: 0, Initiator: 0, Controller: 0, Sentinel: 0 };
    names.forEach(name => { if (agentsByName[name]) counts[agentsByName[name].role]++; });
    return counts;
  }
  function traitCount(names, trait) {
    return names.filter(name => agentsByName[name] && agentsByName[name].traits.includes(trait)).length;
  }

  function roleScore(names) {
    const c = roleCounts(names);
    let score = 52;
    if (c.Controller >= 1) score += 14; else score -= 18;
    if (c.Initiator >= 1) score += 13; else score -= 15;
    if (c.Duelist >= 1) score += 11; else score -= 13;
    if (c.Sentinel >= 1) score += 8;
    if (c.Controller === 2) score += 4;
    if (c.Initiator === 2) score += 4;
    if (c.Duelist === 2) score += 2;
    if (c.Duelist >= 3) score -= 12;
    if (c.Sentinel >= 3) score -= 10;
    if (c.Controller >= 3) score -= 8;
    if (c.Initiator >= 3) score -= 6;
    return clamp(score, 0, 100);
  }

  function mapScore(names, mapName) {
    const map = mapsByName[mapName];
    if (!map || !names.length) return 50;
    let earned = 0;
    let possible = 0;
    Object.entries(map.needs).forEach(([trait, weight]) => {
      possible += weight;
      earned += Math.min(traitCount(names, trait), 2) / 2 * weight;
    });
    const traitPart = possible ? earned / possible * 72 : 36;
    const strong = names.filter(name => agentsByName[name].strongMaps.includes(mapName)).length;
    return clamp(18 + traitPart + strong * 2.2, 0, 100);
  }

  function easeScore(names, rank) {
    const avgEase = average(names.map(name => agentsByName[name].ease));
    const band = rankBand(rank);
    const target = band === 'low' ? 4.3 : band === 'mid' ? 3.7 : 3.1;
    const distancePenalty = Math.abs(avgEase - target) * (band === 'low' ? 18 : 11);
    return clamp(92 - distancePenalty + (avgEase - 3) * 3, 0, 100);
  }

  function synergyScore(names) {
    let score = 58;
    if (traitCount(names, 'entry') && traitCount(names, 'flash')) score += 10;
    if (traitCount(names, 'entry') && traitCount(names, 'info')) score += 8;
    if (traitCount(names, 'control') && traitCount(names, 'postplant')) score += 7;
    if (traitCount(names, 'anchor') && traitCount(names, 'info')) score += 8;
    if (traitCount(names, 'anchor') && traitCount(names, 'stall')) score += 6;
    if (traitCount(names, 'flank') >= 2) score += 3;
    if (!traitCount(names, 'info')) score -= 14;
    if (!traitCount(names, 'control')) score -= 14;
    if (!traitCount(names, 'entry')) score -= 10;
    return clamp(score, 0, 100);
  }

  function sideScore(names, side) {
    const key = side === 'attack' ? 'attack' : 'defense';
    const base = average(names.map(name => agentsByName[name][key])) / 5 * 72;
    const traits = side === 'attack'
      ? [['entry', 8], ['flash', 6], ['info', 6], ['control', 5], ['postplant', 3]]
      : [['anchor', 9], ['info', 7], ['stall', 6], ['control', 4], ['retake', 4]];
    const bonus = traits.reduce((sum, [trait, value]) => sum + Math.min(traitCount(names, trait), 2) / 2 * value, 0);
    return clamp(base + bonus, 0, 100);
  }

  function internalScore(names, mapName, rank) {
    if (!names.length) return 0;
    const power = average(names.map(name => agentsByName[name].power)) / 5 * 100;
    const completeness = names.length / 5;
    const score =
      roleScore(names) * 0.27 +
      mapScore(names, mapName) * 0.25 +
      easeScore(names, rank) * 0.17 +
      synergyScore(names) * 0.16 +
      power * 0.15;
    // Partial compositions are only used for recommendations.
    return score * (0.72 + completeness * 0.28);
  }

  function describeRoleBalance(names) {
    const c = roleCounts(names);
    return data.roles.map(role => ({
      role,
      label: data.roleLabels[role],
      count: c[role],
      comment: roleComment(role, c[role])
    }));
  }
  function roleComment(role, count) {
    if (role === 'Duelist') return count === 0 ? 'エントリー不足。サイトへ入るきっかけを作りにくい' : count === 1 ? 'エントリー役が明確' : count === 2 ? '火力とエントリーは厚い' : '多すぎて情報・守りの厚みが不足しやすい';
    if (role === 'Initiator') return count === 0 ? '情報とスキル合わせが不足' : count === 1 ? '情報役がいる' : count === 2 ? '情報とエントリー補助が厚い' : '情報は多いが火力や守りが薄くなりやすい';
    if (role === 'Controller') return count === 0 ? 'スモーク不足で入口を切れない' : count === 1 ? '最低限のスモークを確保' : count === 2 ? 'エリア取りと守りの切り分けが強い' : 'スモーク過多で他役割が不足しやすい';
    return count === 0 ? '裏取り・サイト守りは人数配置で補う必要あり' : count === 1 ? '守りと裏管理の軸がある' : count === 2 ? '守りは堅いが攻めの速度に注意' : '守り寄りで攻めの突破力が不足しやすい';
  }

  function strengthsAndWeaknesses(names, mapName, rank) {
    const c = roleCounts(names);
    const strengths = [];
    const weaknesses = [];
    if (c.Controller >= 1 && c.Initiator >= 1 && c.Duelist >= 1) strengths.push('スモーク・情報・エントリーの基本役割がそろっています。');
    if (traitCount(names, 'info') >= 2) strengths.push('情報収集が厚く、敵の配置を見て攻め先を変えやすい構成です。');
    if (traitCount(names, 'flash') >= 1 && traitCount(names, 'entry') >= 1) strengths.push('フラッシュとエントリーを合わせやすく、サイト入口を突破しやすいです。');
    if (traitCount(names, 'anchor') >= 1 && traitCount(names, 'stall') >= 1) strengths.push('サイト守りと遅延ができ、味方の到着まで時間を稼ぎやすいです。');
    if (names.filter(name => agentsByName[name].strongMaps.includes(mapName)).length >= 3) strengths.push(mapName + 'と相性のよいエージェントが多めです。');
    if (average(names.map(name => agentsByName[name].ease)) >= 4) strengths.push('扱いやすいエージェントが多く、連携ミスが起きにくい構成です。');
    if (traitCount(names, 'postplant') >= 2) strengths.push('設置後の解除阻止に使えるスキルが多めです。');

    if (c.Controller === 0) weaknesses.push('コントローラーがいないため、入口や射線を切る手段が不足します。');
    if (c.Initiator === 0) weaknesses.push('イニシエーターがいないため、敵位置の確認とスキル合わせが難しくなります。');
    if (c.Duelist === 0) weaknesses.push('デュエリストがいないため、最初にサイトへ入る役割が曖昧になります。');
    if (c.Sentinel === 0) weaknesses.push('センチネルがいないため、裏取り管理と一人守りが不安定になりやすいです。');
    if (traitCount(names, 'info') === 0) weaknesses.push('情報スキルがなく、敵の人数や位置を推測に頼る場面が増えます。');
    if (rankBand(rank) === 'low' && average(names.map(name => agentsByName[name].ease)) < 3.4) weaknesses.push('このランク帯では連携や操作が難しいエージェントが多めです。');
    if (c.Duelist >= 3) weaknesses.push('デュエリストが多く、情報・スモーク・守りの厚みが不足しやすいです。');
    if (sideScore(names, 'attack') < 62) weaknesses.push('攻めの突破力がやや不足しています。入口で止まらない工夫が必要です。');
    if (sideScore(names, 'defense') < 62) weaknesses.push('守りの遅延とサイト保持がやや弱く、リテイク前提になりやすいです。');
    if (!strengths.length) strengths.push('個々の撃ち合いとスキル合わせ次第で戦える構成です。');
    if (!weaknesses.length) weaknesses.push('大きな穴は少なめです。スキルを温存しすぎず、人数有利を作る連携が鍵です。');
    return { strengths: strengths.slice(0, 5), weaknesses: weaknesses.slice(0, 5) };
  }

  function replacementCandidates(names, mapName, rank) {
    const current = internalScore(names, mapName, rank);
    const candidates = [];
    names.forEach(outName => {
      data.agents.forEach(agent => {
        if (names.includes(agent.name)) return;
        const next = names.map(name => name === outName ? agent.name : name);
        const gain = internalScore(next, mapName, rank) - current;
        if (gain > 0.7) candidates.push({ out: outName, into: agent.name, gain, reason: replacementReason(outName, agent.name, mapName, rank) });
      });
    });
    candidates.sort((a, b) => b.gain - a.gain);
    const unique = [];
    const seen = new Set();
    candidates.forEach(candidate => {
      const key = candidate.out + '>' + candidate.into;
      if (!seen.has(key) && unique.length < 3) { seen.add(key); unique.push(candidate); }
    });
    return unique;
  }
  function replacementReason(outName, inName, mapName, rank) {
    const out = agentsByName[outName];
    const into = agentsByName[inName];
    const reasons = [];
    if (into.role !== out.role) reasons.push(data.roleLabels[into.role] + 'を補える');
    if (into.strongMaps.includes(mapName) && !out.strongMaps.includes(mapName)) reasons.push(mapName + 'との相性がよい');
    if (rankBand(rank) === 'low' && into.ease > out.ease) reasons.push('扱いやすく連携ミスが減る');
    if (into.traits.includes('info') && !out.traits.includes('info')) reasons.push('情報収集が増える');
    if (into.traits.includes('control') && !out.traits.includes('control')) reasons.push('スモークで入口を切りやすくなる');
    if (into.traits.includes('anchor') && !out.traits.includes('anchor')) reasons.push('守りと裏管理が安定する');
    if (!reasons.length) reasons.push('役割とマップ適性のバランスがよくなる');
    return reasons.join('、') + 'ため';
  }

  function evaluate(names, mapName, rank) {
    const clean = [...new Set(names)].filter(name => agentsByName[name]).slice(0, 5);
    const score = internalScore(clean, mapName, rank);
    const attack = sideScore(clean, 'attack');
    const defense = sideScore(clean, 'defense');
    const ease = easeScore(clean, rank);
    const band = rankBand(rank);
    const suitability = ease >= 82
      ? 'このランク帯でも扱いやすく、勝ち筋を再現しやすい構成です。'
      : ease >= 68
        ? 'このランク帯で十分戦えます。スキル合わせの声かけを増やすと安定します。'
        : band === 'low'
          ? 'このランク帯では少し難しい構成です。役割を固定し、シンプルな攻めを繰り返すのがおすすめです。'
          : '連携前提の構成です。事前に攻め方とスキル順を決めると力を出しやすくなります。';
    const sw = strengthsAndWeaknesses(clean, mapName, rank);
    return {
      grade: grade(score),
      attackGrade: grade(attack),
      defenseGrade: grade(defense),
      rankSuitability: suitability,
      strengths: sw.strengths,
      weaknesses: sw.weaknesses,
      replacements: replacementCandidates(clean, mapName, rank),
      roleBalance: describeRoleBalance(clean)
    };
  }

  function recommendFill(selected, mapName, rank) {
    const result = [...new Set(selected)].filter(name => agentsByName[name]).slice(0, 5);
    while (result.length < 5) {
      let best = null;
      let bestScore = -Infinity;
      data.agents.forEach(agent => {
        if (result.includes(agent.name)) return;
        const trial = [...result, agent.name];
        let score = internalScore(trial, mapName, rank);
        const counts = roleCounts(trial);
        // Strongly avoid finishing without the three core roles.
        const remaining = 5 - trial.length;
        const missingCore = ['Duelist', 'Initiator', 'Controller'].filter(role => counts[role] === 0).length;
        if (missingCore > remaining) score -= 100;
        if (counts[agent.role] === 1 && ['Duelist', 'Initiator', 'Controller'].includes(agent.role)) score += 3;
        if (score > bestScore) { bestScore = score; best = agent.name; }
      });
      if (!best) break;
      result.push(best);
    }
    return result;
  }

  function namesByRole(names, role) {
    return names.filter(name => agentsByName[name] && agentsByName[name].role === role);
  }
  function joinNames(names) { return names.length ? names.join('、') : '担当を決める'; }

  function strategies(names, mapName, side, rank) {
    const map = mapsByName[mapName] || data.maps[0];
    const band = rankBand(rank);
    const entry = joinNames(namesByRole(names, 'Duelist'));
    const info = joinNames(namesByRole(names, 'Initiator'));
    const control = joinNames(namesByRole(names, 'Controller'));
    const anchor = joinNames(namesByRole(names, 'Sentinel'));
    const simple = band === 'low';
    const advanced = band === 'high';
    const rankNote = simple
      ? '声かけは「入るよ」「スモークお願い」など短く固定し、同じ手順を繰り返しましょう。'
      : advanced
        ? '相手のスキル消費とローテーションを見て、途中で攻め先やテンポを切り替えましょう。'
        : 'スキルを使う順番と入るタイミングを、ラウンド開始前に決めておきましょう。';

    if (side === 'attack') {
      return [
        {
          title: simple ? 'みんなで固まってサイトへ入る' : '情報デフォルトから本命サイトへ',
          aim: mapName + 'の入口をスキルで切り、人数有利でサイトを取る。' + map.feature + '。',
          flow: simple
            ? ['全員で同じ方向へ寄る', '入口前でスモークと情報スキルを使う', 'デュエリストが入り、味方がすぐトレードできる距離で続く', '設置後はサイト内と入口を分けて守る']
            : ['序盤は散らばって音とスキルで情報を取る', '敵の守りが薄い側へ人数を寄せる', 'スモーク・情報・フラッシュを重ねて一気に入る', '設置後は解除阻止スキルを残してクロスファイアを作る'],
          roles: [
            ['エントリー', entry + '：最初に入り、味方が続ける空間を作る'],
            ['情報・補助', info + '：入口の敵を確認し、エントリーを助ける'],
            ['スモーク', control + '：入口と危険な射線を切る'],
            ['裏管理', anchor + '：裏取り警戒と設置後の守りを担当する']
          ],
          caution: '入口で止まるとスキルだけ消費します。入る合図を決め、全員で一気に入りましょう。' + rankNote
        },
        {
          title: advanced ? 'ミッド／中央エリアを取って二択を作る' : '中央エリアを取ってから攻める',
          aim: '中央を取ることで守りを分散させ、左右どちらへも攻められる状態を作る。',
          flow: ['中央入口にスモークと情報を入れる', '安全にエリアを取り、裏取りを警戒する', '敵が寄ったら反対サイト、薄ければそのまま本命へ進む', '設置後は中央側のローテーションを止める'],
          roles: [
            ['エントリー', entry + '：中央の先頭とサイト突入を担当'],
            ['情報・補助', info + '：中央の敵人数とスキルを確認'],
            ['スモーク', control + '：中央の射線とサイト入口を切る'],
            ['裏管理', anchor + '：後ろと設置後の入口を守る']
          ],
          caution: '中央を取った後にバラバラに動くと各個撃破されます。次の攻め先を一人がコールしましょう。' + rankNote
        },
        {
          title: advanced ? 'フェイクで寄せて反対を取る' : '音で寄せて反対側へ行く',
          aim: '片側にスキルと足音で圧をかけ、守りを寄せてから反対サイトを取る。',
          flow: ['1〜2人が片側で音とスキルを見せる', '本隊は静かに反対側へ寄る', '敵のローテーションが見えたら反対サイトへ入る', '設置後は寄ってくる敵を入口で迎える'],
          roles: [
            ['エントリー', entry + '：本命サイトへ最初に入る'],
            ['情報・補助', info + '：フェイク側の圧と本命入口の確認を分担'],
            ['スモーク', control + '：フェイク側と本命側でスモークを配分'],
            ['裏管理', anchor + '：裏取りと設置後の守りを担当']
          ],
          caution: 'フェイク役が倒されると人数不利になります。無理に撃ち合わず、音とスキルで圧をかけるだけにしましょう。' + rankNote
        }
      ];
    }

    return [
      {
        title: simple ? 'サイト入口を固めて時間を稼ぐ' : '情報セットで入口を遅らせる',
        aim: mapName + 'の入口で敵を止め、味方のローテーション時間を稼ぐ。' + map.feature + '。',
        flow: ['各サイトに最低1人、情報役は中央や入口を確認', '敵の足音がしたらすぐコールし、遅延スキルを使う', '一人で無理に倒し切らず、味方が来るまで下がる', '人数がそろったら入口を挟んで取り返す'],
        roles: [
          ['前線', entry + '：安全な位置で初動の撃ち合いとトレードを担当'],
          ['情報・補助', info + '：敵の人数確認とリテイク補助'],
          ['スモーク', control + '：入口を切り、敵の進行を遅らせる'],
          ['サイト守り', anchor + '：サイト内に残り、裏と入口を管理']
        ],
        caution: '一人で前に出過ぎるとサイトが空きます。倒すより「遅らせる」ことを優先しましょう。' + rankNote
      },
      {
        title: advanced ? 'アグレッシブにエリアを取り返す' : '序盤に前に出て情報を取る',
        aim: '守り側から先にエリアを取り、攻めの選択肢を狭める。',
        flow: ['序盤に2人以上で中央や入口前へ出る', 'フラッシュ・情報・スモークを合わせて安全に確認', '敵が多ければすぐ下がり、少なければエリアを保持', '取ったエリアから裏取りとローテーションを警戒する'],
        roles: [
          ['前線', entry + '：前に出る先頭とトレード'],
          ['情報・補助', info + '：敵位置の確認とフラッシュ補助'],
          ['スモーク', control + '：危険な射線を切って前進を助ける'],
          ['サイト守り', anchor + '：サイトを空けすぎないよう残る']
        ],
        caution: '全員で前に出ると反対サイトが空きます。残る人を必ず決めましょう。' + rankNote
      },
      {
        title: 'リテイク前提で人数を残す',
        aim: '無理にサイトを守り切らず、味方全員で取り返して解除する。',
        flow: ['敵の本命が見えたらサイト内の人は安全な位置へ下がる', '味方は急いで寄り、入口前で人数をそろえる', '情報・フラッシュ・スモークを重ねて同時に入る', '解除役を決め、他は入口とサイト内をカバーする'],
        roles: [
          ['前線', entry + '：リテイクの先頭とトレード'],
          ['情報・補助', info + '：サイト内の敵位置を確認'],
          ['スモーク', control + '：解除位置と入口の射線を切る'],
          ['サイト守り', anchor + '：遅延と解除時のカバー']
        ],
        caution: '一人ずつ入ると順番に倒されます。人数がそろうまで入口前で待ちましょう。' + rankNote
      }
    ];
  }

  return { agentsByName, mapsByName, rankBand, grade, roleCounts, evaluate, recommendFill, strategies, internalScore };
});
