(function () {
  'use strict';
  const data = window.AMAGUMO_DATA;
  const logic = window.AMAGUMO_LOGIC;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }
  function fillSelect(select, values, selected) {
    select.innerHTML = values.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('');
    if (selected) select.value = selected;
  }
  function showView(view) {
    $$('.view').forEach(section => {
      const active = section.id === 'view-' + view;
      section.hidden = !active;
      section.classList.toggle('is-active', active);
    });
    $$('.main-nav button').forEach(button => {
      if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-view]');
    if (target) showView(target.dataset.view);
  });

  function createPicker(root, state, onChange) {
    function render() {
      const slots = Array.from({ length: 5 }, (_, index) => {
        const name = state.selected[index];
        const agent = name ? logic.agentsByName[name] : null;
        return `<div class="slot ${name ? 'filled' : ''}"><span>${name ? escapeHtml(name) : '空き枠'}${agent ? `<small>${escapeHtml(data.roleLabels[agent.role])}</small>` : ''}</span></div>`;
      }).join('');
      const groups = data.roles.map(role => {
        const buttons = data.agents.filter(agent => agent.role === role).map(agent => {
          const pressed = state.selected.includes(agent.name);
          return `<button class="agent-button" type="button" data-agent="${escapeHtml(agent.name)}" aria-pressed="${pressed}">${escapeHtml(agent.name)}</button>`;
        }).join('');
        return `<div class="role-group"><h3><span class="role-dot" aria-hidden="true"></span>${escapeHtml(data.roleLabels[role])} <small>(${escapeHtml(role)})</small></h3><div class="agent-grid">${buttons}</div></div>`;
      }).join('');
      root.innerHTML = `<div class="selected-slots" aria-label="選択中の構成">${slots}</div>${groups}`;
      root.querySelectorAll('[data-agent]').forEach(button => {
        button.addEventListener('click', () => {
          const name = button.dataset.agent;
          if (state.selected.includes(name)) state.selected = state.selected.filter(item => item !== name);
          else if (state.selected.length < 5) state.selected = [...state.selected, name];
          render();
          onChange();
        });
      });
    }
    render();
    return { render };
  }

  fillSelect($('#eval-map'), data.maps.map(map => map.name), 'Ascent');
  fillSelect($('#strategy-map'), data.maps.map(map => map.name), 'Ascent');
  fillSelect($('#eval-rank'), data.ranks, 'Gold 1');
  fillSelect($('#strategy-rank'), data.ranks, 'Gold 1');

  const evalState = { selected: [] };
  const strategyState = { selected: [] };
  let evalPicker;
  let strategyPicker;

  function updateEvalControls() {
    const remaining = 5 - evalState.selected.length;
    $('#eval-submit').disabled = remaining !== 0;
    $('#eval-help').textContent = remaining === 0
      ? '5人そろいました。「評価する」を押してください。'
      : `あと${remaining}人選んでください。`;
  }
  function updateStrategyControls() {
    const remaining = 5 - strategyState.selected.length;
    $('#strategy-submit').disabled = remaining !== 0;
    $('#strategy-help').textContent = remaining === 0
      ? '5人そろいました。「作戦を出す」を押してください。'
      : `あと${remaining}人選んでください。`;
  }
  evalPicker = createPicker($('#eval-picker'), evalState, updateEvalControls);
  strategyPicker = createPicker($('#strategy-picker'), strategyState, updateStrategyControls);
  updateEvalControls();
  updateStrategyControls();

  $('#eval-recommend').addEventListener('click', () => {
    evalState.selected = logic.recommendFill(evalState.selected, $('#eval-map').value, $('#eval-rank').value);
    evalPicker.render();
    updateEvalControls();
  });
  $('#eval-clear').addEventListener('click', () => {
    evalState.selected = [];
    evalPicker.render();
    updateEvalControls();
    $('#eval-result').innerHTML = '';
  });
  $('#strategy-recommend').addEventListener('click', () => {
    strategyState.selected = logic.recommendFill(strategyState.selected, $('#strategy-map').value, $('#strategy-rank').value);
    strategyPicker.render();
    updateStrategyControls();
  });
  $('#strategy-clear').addEventListener('click', () => {
    strategyState.selected = [];
    strategyPicker.render();
    updateStrategyControls();
    $('#strategy-result').innerHTML = '';
  });

  function listHtml(items) {
    return `<ul class="result-list">${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
  }

  $('#eval-submit').addEventListener('click', () => {
    const map = $('#eval-map').value;
    const rank = $('#eval-rank').value;
    const result = logic.evaluate(evalState.selected, map, rank);
    const replacements = result.replacements.length
      ? result.replacements.map(item => `<div class="replacement"><strong>${escapeHtml(item.out)} → ${escapeHtml(item.into)}</strong><br>${escapeHtml(item.reason)}。</div>`).join('')
      : '<p>大きな改善になる入れ替え候補は見つかりませんでした。今の構成のバランスを活かしましょう。</p>';
    const roleBalance = result.roleBalance.map(item => `
      <div class="role-row"><div>${escapeHtml(item.label)}<br><small>${escapeHtml(item.role)}</small></div><strong>${item.count}</strong><span>${escapeHtml(item.comment)}</span></div>`).join('');

    $('#eval-result').innerHTML = `
      <section class="card result-hero" aria-labelledby="eval-result-title">
        <div class="grade-badge" aria-label="総合評価 ${result.grade}"><span>${result.grade}<small>OVERALL</small></span></div>
        <div>
          <p class="eyebrow">${escapeHtml(map)} / ${escapeHtml(rank)}</p>
          <h2 id="eval-result-title">総合評価 ${result.grade}</h2>
          <p><strong>構成：</strong>${evalState.selected.map(escapeHtml).join('、')}</p>
          <p><strong>ランク帯適性：</strong>${escapeHtml(result.rankSuitability)}</p>
          <div class="mini-grades">
            <span class="mini-grade">攻め評価<strong>${result.attackGrade}</strong></span>
            <span class="mini-grade">守り評価<strong>${result.defenseGrade}</strong></span>
          </div>
          <p class="status">この評価は公式評価ではなく、雨雲の推定です。</p>
        </div>
      </section>
      <div class="result-grid">
        <section class="card"><h2>強み</h2>${listHtml(result.strengths)}</section>
        <section class="card"><h2>弱み</h2>${listHtml(result.weaknesses)}</section>
        <section class="card"><h2>入れ替え候補</h2>${replacements}</section>
        <section class="card"><h2>役割バランス詳細</h2><div class="role-balance">${roleBalance}</div></section>
      </div>`;
    $('#eval-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#strategy-submit').addEventListener('click', () => {
    const map = $('#strategy-map').value;
    const side = $('#strategy-side').value;
    const rank = $('#strategy-rank').value;
    const patterns = logic.strategies(strategyState.selected, map, side, rank);
    $('#strategy-result').innerHTML = `
      <div class="page-heading">
        <p class="eyebrow">${escapeHtml(map)} / ${side === 'attack' ? '攻め' : '守り'} / ${escapeHtml(rank)}</p>
        <h2>作戦3パターン</h2>
        <p><strong>構成：</strong>${strategyState.selected.map(escapeHtml).join('、')}</p>
      </div>
      <div class="strategy-list">
        ${patterns.map((pattern, index) => `
          <article class="card strategy-card">
            <span class="strategy-number">パターン ${index + 1}</span>
            <h2>${escapeHtml(pattern.title)}</h2>
            <p><strong>狙い：</strong>${escapeHtml(pattern.aim)}</p>
            <div class="strategy-columns">
              <div><h3>動きの流れ</h3><ol>${pattern.flow.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ol></div>
              <div><h3>役割ごとの仕事</h3><ul>${pattern.roles.map(([role, job]) => `<li><strong>${escapeHtml(role)}：</strong>${escapeHtml(job)}</li>`).join('')}</ul></div>
            </div>
            <p class="caution"><strong>注意点：</strong>${escapeHtml(pattern.caution)}</p>
          </article>`).join('')}
      </div>`;
    $('#strategy-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const categories = [...new Set(data.glossary.map(item => item.category))];
  $('#glossary-category').innerHTML = '<option value="">すべて</option>' + categories.map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');

  function renderGlossary() {
    const query = $('#glossary-search').value.trim().toLowerCase();
    const category = $('#glossary-category').value;
    const items = data.glossary.filter(item => {
      const matchesQuery = !query || item.term.toLowerCase().includes(query) || item.definition.toLowerCase().includes(query);
      const matchesCategory = !category || item.category === category;
      return matchesQuery && matchesCategory;
    });
    $('#glossary-count').textContent = `${items.length}語を表示しています。`;
    $('#glossary-list').innerHTML = items.length
      ? items.map(item => `<article class="term-card"><span class="term-category">${escapeHtml(item.category)}</span><h3>${escapeHtml(item.term)}</h3><p>${escapeHtml(item.definition)}</p></article>`).join('')
      : '<p>見つかりませんでした。検索ワードを変えてみてください。</p>';
  }
  $('#glossary-search').addEventListener('input', renderGlossary);
  $('#glossary-category').addEventListener('change', renderGlossary);
  renderGlossary();

  const quiz = { correct: 0, streak: 0, current: null, answered: false, lastTerm: '' };
  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function updateQuizScore() {
    $('#quiz-correct').textContent = quiz.correct;
    $('#quiz-streak').textContent = quiz.streak;
  }
  function nextQuiz() {
    const pool = data.glossary.filter(item => item.term !== quiz.lastTerm);
    const answer = pool[Math.floor(Math.random() * pool.length)];
    quiz.current = answer;
    quiz.lastTerm = answer.term;
    quiz.answered = false;
    const sameCategory = shuffle(data.glossary.filter(item => item.category === answer.category && item.term !== answer.term));
    const others = shuffle(data.glossary.filter(item => item.category !== answer.category));
    const choices = shuffle([answer, ...sameCategory.slice(0, 3), ...others].slice(0, 4));
    $('#quiz-area').innerHTML = `
      <p class="quiz-question">「${escapeHtml(answer.definition)}」<br>この意味の用語はどれ？</p>
      <div class="quiz-choices">
        ${choices.map(choice => `<button class="choice-button" type="button" data-choice="${escapeHtml(choice.term)}">${escapeHtml(choice.term)}</button>`).join('')}
      </div>
      <div id="quiz-feedback" aria-live="polite"></div>
      <div class="action-row">
        <button id="quiz-end" class="button ghost" type="button">クイズを終了</button>
      </div>`;
    $$('#quiz-area [data-choice]').forEach(button => {
      button.addEventListener('click', () => answerQuiz(button));
    });
    $('#quiz-end').addEventListener('click', endQuiz);
  }
  function answerQuiz(button) {
    if (quiz.answered) return;
    quiz.answered = true;
    const selected = button.dataset.choice;
    const isCorrect = selected === quiz.current.term;
    if (isCorrect) { quiz.correct++; quiz.streak++; }
    else quiz.streak = 0;
    updateQuizScore();
    $$('#quiz-area [data-choice]').forEach(choice => {
      choice.disabled = true;
      if (choice.dataset.choice === quiz.current.term) choice.classList.add('correct');
      else if (choice === button) choice.classList.add('wrong');
    });
    $('#quiz-feedback').innerHTML = `
      <div class="quiz-feedback">
        <strong>${isCorrect ? '正解！' : '残念、正解は「' + escapeHtml(quiz.current.term) + '」です。'}</strong>
        <p>${escapeHtml(quiz.current.term)}：${escapeHtml(quiz.current.definition)}</p>
        <button id="quiz-next" class="button primary" type="button">次の問題</button>
      </div>`;
    $('#quiz-next').addEventListener('click', nextQuiz);
  }
  function endQuiz() {
    $('#quiz-area').innerHTML = `
      <p>おつかれさま！正解数は <strong>${quiz.correct}</strong> 問でした。</p>
      <button id="quiz-restart" class="button primary" type="button">もう一度始める</button>`;
    $('#quiz-restart').addEventListener('click', () => {
      quiz.correct = 0;
      quiz.streak = 0;
      updateQuizScore();
      nextQuiz();
    });
  }
  $('#quiz-start').addEventListener('click', nextQuiz);

  $('#feedback-form').addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('#feedback-name').value.trim() || '名前なし';
    const category = $('#feedback-category').value;
    const body = $('#feedback-body').value.trim();
    const text = `【雨雲 要望】\n名前：${name}\nカテゴリ：${category}\n内容：\n${body}`;
    const status = $('#feedback-status');
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'コピーしました。まだ送信されていないので、開発者へ貼り付けて送ってください。';
    } catch (error) {
      status.textContent = '自動コピーできませんでした。入力内容を選択してコピーしてください。';
    }
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
