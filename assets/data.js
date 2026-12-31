(function (root, factory) {
  const data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  root.AMAGUMO_DATA = data;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const roles = ['Duelist', 'Initiator', 'Controller', 'Sentinel'];
  const roleLabels = {
    Duelist: 'デュエリスト',
    Initiator: 'イニシエーター',
    Controller: 'コントローラー',
    Sentinel: 'センチネル'
  };

  // ease / attack / defense / power are 1-5 heuristic values used only by Amagumo.
  // They are intentionally explainable and easy to update in one place.
  const agentRows = [
    // name, role, ease, attack, defense, power, traits, strong maps
    ['Hush', 'Duelist', 3, 5, 3, 4, ['entry', 'mobility', 'flank'], ['Split', 'Sunset', 'Lotus']],
    ['Iso', 'Duelist', 4, 4, 3, 3, ['entry', 'lurk'], ['Ascent', 'Haven', 'Sunset']],
    ['Jett', 'Duelist', 3, 5, 4, 5, ['entry', 'mobility', 'flank'], ['Ascent', 'Breeze', 'Icebox', 'Abyss']],
    ['Neon', 'Duelist', 3, 5, 2, 4, ['entry', 'mobility', 'flank'], ['Lotus', 'Sunset', 'Fracture']],
    ['Phoenix', 'Duelist', 5, 4, 3, 3, ['entry', 'flash', 'heal'], ['Bind', 'Ascent', 'Sunset']],
    ['Raze', 'Duelist', 4, 5, 3, 4, ['entry', 'mobility', 'postplant'], ['Bind', 'Split', 'Lotus', 'Sunset']],
    ['Reyna', 'Duelist', 5, 4, 3, 3, ['entry', 'lurk', 'heal'], ['Bind', 'Ascent', 'Haven']],
    ['Waylay', 'Duelist', 3, 5, 3, 4, ['entry', 'mobility', 'flank'], ['Lotus', 'Sunset', 'Abyss']],
    ['Yoru', 'Duelist', 2, 4, 3, 4, ['entry', 'flash', 'flank', 'lurk'], ['Bind', 'Lotus', 'Fracture', 'Pearl']],

    ['Breach', 'Initiator', 4, 5, 3, 4, ['flash', 'info', 'retake'], ['Split', 'Fracture', 'Sunset', 'Lotus']],
    ['Fade', 'Initiator', 4, 4, 4, 4, ['info', 'retake'], ['Ascent', 'Lotus', 'Bind', 'Sunset']],
    ['Gekko', 'Initiator', 5, 4, 3, 3, ['flash', 'info', 'postplant'], ['Bind', 'Lotus', 'Sunset']],
    ['KAY/O', 'Initiator', 4, 4, 4, 4, ['flash', 'info', 'retake'], ['Ascent', 'Icebox', 'Breeze', 'Abyss']],
    ['Skye', 'Initiator', 4, 4, 4, 4, ['flash', 'info', 'heal'], ['Bind', 'Ascent', 'Breeze', 'Lotus']],
    ['Sova', 'Initiator', 3, 4, 4, 5, ['info', 'postplant', 'retake'], ['Ascent', 'Breeze', 'Icebox', 'Abyss', 'Haven']],
    ['Tejo', 'Initiator', 4, 5, 3, 4, ['info', 'postplant', 'retake'], ['Ascent', 'Bind', 'Lotus', 'Sunset']],

    ['Astra', 'Controller', 2, 4, 5, 4, ['control', 'stall', 'retake'], ['Lotus', 'Pearl', 'Split', 'Abyss']],
    ['Brimstone', 'Controller', 5, 4, 4, 4, ['control', 'postplant'], ['Bind', 'Ascent', 'Fracture']],
    ['Clove', 'Controller', 5, 4, 3, 4, ['control', 'heal'], ['Ascent', 'Sunset', 'Bind']],
    ['Harbor', 'Controller', 4, 5, 3, 3, ['control', 'entry'], ['Pearl', 'Lotus', 'Icebox']],
    ['Miks', 'Controller', 4, 4, 4, 4, ['control', 'heal', 'stall'], ['Ascent', 'Lotus', 'Sunset']],
    ['Omen', 'Controller', 4, 4, 4, 5, ['control', 'flank', 'lurk'], ['Ascent', 'Haven', 'Lotus', 'Sunset', 'Abyss']],
    ['Viper', 'Controller', 3, 4, 5, 5, ['control', 'stall', 'postplant', 'lurk'], ['Breeze', 'Icebox', 'Bind', 'Pearl', 'Abyss']],

    ['Chamber', 'Sentinel', 4, 3, 5, 4, ['anchor', 'flank', 'lurk'], ['Ascent', 'Breeze', 'Pearl', 'Abyss']],
    ['Cypher', 'Sentinel', 3, 3, 5, 5, ['anchor', 'info', 'stall'], ['Bind', 'Sunset', 'Split', 'Ascent']],
    ['Deadlock', 'Sentinel', 4, 3, 5, 3, ['anchor', 'stall', 'retake'], ['Ascent', 'Split', 'Sunset']],
    ['Killjoy', 'Sentinel', 4, 3, 5, 5, ['anchor', 'info', 'stall', 'postplant'], ['Ascent', 'Icebox', 'Lotus', 'Pearl']],
    ['Sage', 'Sentinel', 5, 3, 4, 3, ['anchor', 'stall', 'heal'], ['Split', 'Icebox', 'Ascent']],
    ['Veto', 'Sentinel', 3, 3, 5, 4, ['anchor', 'info', 'stall'], ['Bind', 'Lotus', 'Sunset']],
    ['Vyse', 'Sentinel', 3, 3, 5, 4, ['anchor', 'stall', 'retake'], ['Ascent', 'Sunset', 'Lotus', 'Abyss']]
  ];

  const agents = agentRows.map(function (row) {
    return {
      name: row[0], role: row[1], ease: row[2], attack: row[3], defense: row[4],
      power: row[5], traits: row[6], strongMaps: row[7]
    };
  });

  const maps = [
    { name: 'Abyss', sites: 'A / B', feature: '落下エリアと長い射線があり、エリア取りと落下対策が大事', needs: { info: 3, control: 3, mobility: 2, anchor: 2, flank: 2 } },
    { name: 'Ascent', sites: 'A / B', feature: 'ミッドの取り合いとサイト入口の制圧が勝敗を分けやすい', needs: { info: 3, control: 3, entry: 2, anchor: 2, retake: 2 } },
    { name: 'Bind', sites: 'A / B', feature: 'テレポーターで裏取りとフェイクが強い、近距離戦多め', needs: { entry: 3, flash: 2, control: 2, anchor: 3, flank: 2 } },
    { name: 'Breeze', sites: 'A / B', feature: '広く長い射線が多く、情報とスモークの使い方が重要', needs: { info: 3, control: 3, mobility: 2, anchor: 2, lurk: 2 } },
    { name: 'Corrode', sites: 'A / B', feature: '中距離の撃ち合いとエリアの切り分けが重要', needs: { info: 2, control: 3, entry: 2, anchor: 2, stall: 2 } },
    { name: 'Fracture', sites: 'A / B', feature: '攻めが両側から挟める特殊構造。守りの情報共有が必須', needs: { entry: 3, flash: 2, info: 3, anchor: 2, retake: 3 } },
    { name: 'Haven', sites: 'A / B / C', feature: '3サイトで守りが薄くなりやすく、情報とローテーションが鍵', needs: { info: 3, control: 3, entry: 2, anchor: 2, flank: 2 } },
    { name: 'Icebox', sites: 'A / B', feature: '高低差と狭い入口が多く、サイト内制圧と設置後が大事', needs: { control: 3, info: 2, mobility: 2, postplant: 3, anchor: 2 } },
    { name: 'Lotus', sites: 'A / B / C', feature: '3サイトと回転ドア。速い展開と裏取り管理が重要', needs: { entry: 3, info: 3, control: 2, flank: 2, retake: 2 } },
    { name: 'Pearl', sites: 'A / B', feature: 'ミッドとロングのエリア取り、ラーク対策が重要', needs: { control: 3, info: 2, lurk: 2, anchor: 2, stall: 2 } },
    { name: 'Split', sites: 'A / B', feature: 'ミッドと狭い入口の制圧が中心。近距離スキルが強い', needs: { entry: 3, flash: 3, control: 2, anchor: 2, stall: 2 } },
    { name: 'Summit', sites: 'A / B', feature: '高低差と中央エリアの主導権が大事', needs: { info: 3, control: 3, mobility: 2, anchor: 2, retake: 2 } },
    { name: 'Sunset', sites: 'A / B', feature: 'ミッド制圧とサイト入口のスキル合わせが重要', needs: { entry: 3, info: 3, control: 2, anchor: 2, flash: 2 } }
  ];

  const rankTiers = ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ascendant', 'Immortal'];
  const ranks = [];
  rankTiers.forEach(function (tier) {
    [1, 2, 3].forEach(function (division) { ranks.push(tier + ' ' + division); });
  });
  ranks.push('Radiant');

  const glossary = [
    ['エントリー', '基本', 'サイトへ最初に入り、味方が続ける空間を作る動き。'],
    ['トレード', '基本', '味方が倒された直後に、倒した敵を倒し返すこと。'],
    ['カバー', '基本', '味方の射線や死角を守り、撃ち合いを助けること。'],
    ['ピーク', '基本', '角から顔を出して敵を確認したり撃ったりすること。'],
    ['ジャンプピーク', '基本', 'ジャンプしながら短く顔を出し、安全に情報を取る動き。'],
    ['オフアングル', '基本', '敵が予想しにくい位置や高さで待ち伏せすること。'],
    ['クロスファイア', '基本', '複数人で交差する射線を作り、敵を挟む配置。'],
    ['プリエイム', '基本', '敵が出そうな場所へあらかじめ照準を置いておくこと。'],
    ['ドライ', '攻め', 'スキルを使わず、銃の撃ち合いだけでエリアを取ること。'],
    ['ラッシュ', '攻め', '人数を固めて一気にサイトへ攻め込む作戦。'],
    ['エグゼキュート', '攻め', 'スモークやフラッシュなどを合わせてサイトを制圧する一連の動き。'],
    ['デフォルト', '攻め', '序盤に散らばって情報を取り、相手の配置を見て攻め先を決める形。'],
    ['フェイク', '攻め', '攻めるふりをして敵を寄せ、反対側を攻める作戦。'],
    ['ラーク', '攻め', '本隊と離れて裏取りやローテーション中の敵を狙う動き。'],
    ['スプリット', '攻め', '複数方向から同時にサイトへ入り、守りを挟む攻め方。'],
    ['ポストプラント', '攻め', 'スパイク設置後に、解除を止めるための配置やスキル運用。'],
    ['設置', '攻め', 'スパイクをサイトに置くこと。プラントとも言う。'],
    ['解除', '守り', '設置されたスパイクを止めること。ディフューズとも言う。'],
    ['アンカー', '守り', 'サイトに残って入口を守り、味方の到着まで時間を稼ぐ役割。'],
    ['リテイク', '守り', '取られたサイトを味方で取り返し、解除を目指す動き。'],
    ['ローテーション', '守り', '敵の攻め先に合わせて、別の場所から味方が移動すること。'],
    ['スタック', '守り', '一つのサイトに人数を寄せて守る配置。'],
    ['アグレッシブ', '守り', '守り側が前に出てエリアや情報を取りに行く動き。'],
    ['遅延', '守り', 'スキルや射線で敵の進行を遅らせ、味方の到着を待つこと。'],
    ['情報', '基本', '敵の位置や人数など、判断材料になる手がかり。'],
    ['エリア取り', '基本', 'マップの一部を制圧し、安全に動ける範囲を広げること。'],
    ['ミッド', '基本', 'マップ中央付近のエリア。攻守の主導権に関わりやすい。'],
    ['チョーク', '基本', '通路が狭くなり、敵が集中しやすい入口付近。'],
    ['スモーク', 'スキル', '視界を遮る煙。入口を切ったり安全に移動したりする。'],
    ['フラッシュ', 'スキル', '敵の視界を奪い、エントリーやピークを助けるスキル。'],
    ['モリー', 'スキル', '地面にダメージエリアを作り、敵をどかしたり遅らせたりするスキル全般。'],
    ['ウルト', 'スキル', 'アルティメット。強い効果を持つ必殺技で、ポイントを貯めて使う。'],
    ['スキル合わせ', 'スキル', '複数人のスキルをタイミングよく重ねて使うこと。'],
    ['バイ', '経済', '武器やシールド、スキルを買うこと。'],
    ['フルバイ', '経済', 'チーム全員が十分な武器と装備を買える状態。'],
    ['エコ', '経済', 'お金を温存し、安い武器や無購入でラウンドを戦うこと。'],
    ['フォースバイ', '経済', 'お金が苦しくても無理に武器を買って勝ちを狙うこと。'],
    ['セーブ', '経済', '負けが濃厚な時に武器を残して次ラウンドへ持ち越すこと。'],
    ['ドロップ', '経済', 'お金のある味方が武器を買って渡すこと。'],
    ['ピストルラウンド', '経済', '各ハーフ最初の、初期武器中心のラウンド。'],
    ['ボーナスラウンド', '経済', 'ピストル勝利後、安めの武器で相手のフルバイに挑むことが多いラウンド。'],
    ['コール', 'コール', '敵の位置や作戦などを味方へ伝える声かけ。'],
    ['ワンコール', 'コール', '一人しかいない敵を見た時に伝える情報。'],
    ['HPコール', 'コール', '敵に与えたダメージ量を伝えること。'],
    ['スキルコール', 'コール', '敵が使ったスキルや残りスキルを伝えること。'],
    ['タイミング合わせ', 'コール', '複数方向から同時に入るため、声をかけて動きをそろえること。'],
    ['NT', 'コール', 'Nice Tryの略。惜しかった味方をねぎらう言葉。'],
    ['GG', 'コール', 'Good Gameの略。試合終了時などに使う挨拶。'],
    ['クラッチ', '基本', '不利な人数状況からラウンドを勝ち切ること。'],
    ['ACE', '基本', '一人で敵5人全員を倒すこと。']
  ].map(function (row) { return { term: row[0], category: row[1], definition: row[2] }; });

  return { roles, roleLabels, agents, maps, ranks, glossary };
});
