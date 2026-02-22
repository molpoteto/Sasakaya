'use strict';

// ─── 定数 ───────────────────────────────────────
const CLOSING_MESSAGES = [
    '本日もお疲れさまでしたわ。よく頑張りましたのよ。',
    'ゆっくり休んでくださいませ。あなたはそれに値しますわ。',
    '今日のあなたは、昨日のあなたより少しだけ前へ進みましたわよ。',
    '振り返る心が、あなたを豊かにしていくのですわ。',
    '今日も一日、丁寧に過ごされましたのね。お見事ですわ。',
    'どんな一日でも、向き合ったことを誇りに思ってくださいませ。',
    '明日もまた、あなたらしいペースで進めばよろしいのですわ。',
];

const CATEGORY_LABELS = {
    food: '🍚 食事',
    health: '💪 健康',
    work: '💼 仕事',
    communication: '💬 つながり',
    finance: '💰 お金',
    mindfulness: '🌸 気づき',
    hobby: '🎨 趣味',
    selfcare: '✨ セルフケア',
    social: '🌍 社会',
    rest: '😴 休息',
    quirky: '🌀 ふしぎ',
};

// ─── 状態 ───────────────────────────────────────
let state = {
    allQuestions: [],
    categoryMessages: {},
    sessionQueue: [],
    currentIndex: 0,
    answered: null, // 'yes' | 'no' | 'skip' | null
    yesCount: 0,
    noCount: 0,
    skipCount: 0,
};

// ─── 要素取得 ───────────────────────────────────
const $ = (id) => document.getElementById(id);
const views = {
    start: $('view-start'),
    question: $('view-question'),
    end: $('view-end'),
};

// ─── ビュー切替 ─────────────────────────────────
function showView(name) {
    Object.values(views).forEach((v) => v.classList.remove('active'));
    views[name].classList.add('active');
    views[name].scrollTop = 0;
}

// ─── ユーティリティ ──────────────────────────────
function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

// ─── セッション構築 ──────────────────────────────
function buildSession(questions) {
    const quirky = questions.filter((q) => q.isQuirky);
    const normal = questions.filter((q) => !q.isQuirky);

    // 不思議系を最低1件確保。他はランダム
    const shuffledNormal = shuffle(normal);
    const shuffledQuirky = shuffle(quirky);

    // 1セッション最大 30 問（normal 29 + quirky 1〜）
    const MAX = 30;
    const quirkyCount = Math.max(1, Math.floor(Math.random() * 3) + 1);
    const normalCount = MAX - quirkyCount;

    const picked = [
        ...shuffledNormal.slice(0, normalCount),
        ...shuffledQuirky.slice(0, quirkyCount),
    ];

    return shuffle(picked);
}

// ─── 質問表示 ────────────────────────────────────
function displayQuestion() {
    const q = state.sessionQueue[state.currentIndex];
    if (!q) return;

    // リセット
    state.answered = null;
    $('btn-yes').classList.remove('selected');
    $('btn-no').classList.remove('selected');
    $('msg-card').classList.remove('show', 'yes', 'no', 'skip');
    $('msg-card').textContent = '';
    $('nav-row').style.display = 'none';

    // カテゴリタグ
    const tag = $('question-tag');
    tag.textContent = CATEGORY_LABELS[q.category] || q.category;
    tag.className = 'question-tag' + (q.isQuirky ? ' quirky' : '');

    // 質問テキスト
    $('question-text').textContent = q.text;

    // カウンター＆プログレス
    const total = state.sessionQueue.length;
    const current = state.currentIndex + 1;
    $('question-counter').textContent = `${current} / ${total}`;
    $('progress-bar-fill').style.width = `${(current / total) * 100}%`;
}

// ─── 回答処理 ────────────────────────────────────
function handleAnswer(type) {
    if (state.answered !== null) return;
    state.answered = type;

    const q = state.sessionQueue[state.currentIndex];
    const msgs = state.categoryMessages[q.category];

    let msg = '';
    let msgClass = type;

    if (type === 'yes') {
        state.yesCount++;
        msg = pickRandom(msgs.yes);
        $('btn-yes').classList.add('selected');
    } else if (type === 'no') {
        state.noCount++;
        msg = pickRandom(msgs.no);
        $('btn-no').classList.add('selected');
    } else {
        state.skipCount++;
        msg = pickRandom(msgs.skip);
    }

    const card = $('msg-card');
    card.textContent = msg;
    card.className = `message-card show ${msgClass}`;

    $('nav-row').style.display = 'flex';
}

// ─── 次の質問へ ──────────────────────────────────
function handleNext() {
    if (state.answered === null) {
        handleAnswer('skip');
        return;
    }
    state.currentIndex++;
    if (state.currentIndex >= state.sessionQueue.length) {
        showEnd();
    } else {
        displayQuestion();
    }
}

// ─── セッション終了 ──────────────────────────────
function handleFinish() {
    if (state.answered === null) {
        state.skipCount++;
        state.currentIndex++;
    }
    showEnd();
}

function showEnd() {
    const total = state.yesCount + state.noCount + state.skipCount;
    const yesRate = total > 0 ? Math.round((state.yesCount / total) * 100) : 0;

    $('closing-message').textContent = pickRandom(CLOSING_MESSAGES);

    let statsText = `回答した質問: ${total}問`;
    if (total > 0) {
        statsText += `\nはい: ${state.yesCount}問（${yesRate}%）／ いいえ: ${state.noCount}問`;
        if (state.skipCount > 0) statsText += `／ スキップ: ${state.skipCount}問`;
    }
    $('end-stats').textContent = statsText;

    showView('end');
}

// ─── セッション開始 ──────────────────────────────
function startSession() {
    state.sessionQueue = buildSession(state.allQuestions);
    state.currentIndex = 0;
    state.answered = null;
    state.yesCount = 0;
    state.noCount = 0;
    state.skipCount = 0;

    displayQuestion();
    showView('question');
}

// ─── データ読み込み ──────────────────────────────
async function loadData() {
    try {
        const res = await fetch('./questions.json');
        const data = await res.json();
        state.allQuestions = data.questions;
        state.categoryMessages = data.categoryMessages;
        $('btn-start').disabled = false;
        $('btn-start').textContent = 'はじめる ✦';
    } catch (e) {
        console.error('質問データの読み込みに失敗しましたわ:', e);
        $('btn-start').textContent = 'データ読込エラー';
    }
}

// ─── イベント登録 ────────────────────────────────
function init() {
    $('btn-start').addEventListener('click', startSession);
    $('btn-restart').addEventListener('click', startSession);

    $('btn-yes').addEventListener('click', () => handleAnswer('yes'));
    $('btn-no').addEventListener('click', () => handleAnswer('no'));
    $('btn-next').addEventListener('click', handleNext);
    $('btn-finish').addEventListener('click', handleFinish);

    showView('start');
    loadData();
}

// ─── Service Worker 登録 ─────────────────────────
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./service-worker.js').catch(() => { });
    });
}

document.addEventListener('DOMContentLoaded', init);
