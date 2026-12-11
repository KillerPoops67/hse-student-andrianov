window.onload = function () {
  initOpenLayersMap();
  initVirtualChat();
};

// 1. Интерактивная карта OpenLayers (МИЭМ, Таллинская 34)
function initOpenLayersMap() {
  const mapEl = document.getElementById('map');
  if (!mapEl || typeof ol === 'undefined') return;

  const miemCoords = ol.proj.fromLonLat([37.4095, 55.8035]);

  const marker = new ol.Feature({
    geometry: new ol.geom.Point(miemCoords)
  });

  marker.setStyle(new ol.style.Style({
    image: new ol.style.Circle({
      radius: 8,
      fill: new ol.style.Fill({ color: '#059669' }),
      stroke: new ol.style.Stroke({ color: '#ffffff', width: 2.5 })
    })
  }));

  new ol.Map({
    target: 'map',
    layers: [
      new ol.layer.Tile({
        source: new ol.source.OSM()
      }),
      new ol.layer.Vector({
        source: new ol.source.Vector({
          features: [marker]
        })
      })
    ],
    view: new ol.View({
      center: miemCoords,
      zoom: 16
    })
  });
}

// 2. Виртуальный чат с автоответами по ключевым словам и голосовыми сообщениями
function initVirtualChat() {
  const toggleBtn = document.getElementById('chat-toggle');
  const closeBtn = document.getElementById('chat-close');
  const chatBox = document.getElementById('chat-box');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatLog = document.getElementById('chat-log');
  const voiceBtn = document.getElementById('voice-btn');

  if (!toggleBtn || !chatBox || !chatForm) return;

  const keywordGroups = [
    {
      words: ['привет', 'здравствуй', 'хай', 'ку', 'добрый'],
      replies: [
        'Привет! Рад видеть тебя на моей странице.',
        'Здарова! Чем могу помочь?',
        'Привет! Как продвигается модуль?'
      ]
    },
    {
      words: ['вшэ', 'миэм', 'вышка', 'учёб', 'учеб', 'бпм'],
      replies: [
        'Учусь на 4 курсе в БПМ233 - впереди преддипломная практика и защита ВКР!',
        'В МИЭМ на Таллинской 34 скучать точно не приходится.',
        'Четыре модуля в год держат в отличном тонусе.'
      ]
    },
    {
      words: ['проект', 'слух', 'распозна', 'вызов'],
      replies: [
        'Да, я делал «Распознаватель вызова для людей с ослабленным слухом» - интересная прикладная задача!',
        'Проект с распознаванием вызовов помог хорошо прокачать практику обработки сигналов и кода.',
        'Если интересно узнать подробнее про проект - напиши мне в Telegram @nogagirafa.'
      ]
    },
    {
      words: ['python', 'питон', 'бд', 'sql', 'код', 'зрение'],
      replies: [
        'Python, компьютерное зрение и PostgreSQL - мои главные инструменты сейчас.',
        'Люблю задачи на анализ данных и проектирование баз.',
        'Если нужен совет по коду или SQL - пиши!'
      ]
    },
    {
      words: ['тг', 'телеграм', 'telegram', 'связ', 'контакт'],
      replies: [
        'Быстрее всего отвечаю в Telegram: @nogagirafa.',
        'Лови мой Telegram: @nogagirafa - пиши по любым вопросам!',
        'Можно написать в @nogagirafa или оставить сообщение в форме обратной связи.'
      ]
    },
    {
      words: ['сноуборд', 'горы', 'отдых', 'зима'],
      replies: [
        'Сноуборд - лучший способ перезагрузиться после модуля!',
        'После гор даже численные методы решаются бодрее.',
        'Зимой стараюсь выбираться покататься с друзьями.'
      ]
    }
  ];

  const fallbackReplies = [
    'Интересно! Расскажи чуть подробнее.',
    'Принял, отвечу позже - сейчас на паре в МИЭМ.',
    'Хороший вопрос! Можешь также написать мне в Telegram @nogagirafa.'
  ];

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function buildReply(message) {
    const lower = message.toLowerCase();
    for (let i = 0; i < keywordGroups.length; i++) {
      if (keywordGroups[i].words.some(function (w) { return lower.includes(w); })) {
        return pickRandom(keywordGroups[i].replies);
      }
    }
    return pickRandom(fallbackReplies);
  }

  function appendMessage(content, role, isHtml) {
    const div = document.createElement('div');
    div.className = 'chat-msg ' + role;
    if (isHtml) div.innerHTML = content;
    else div.textContent = content;
    chatLog.appendChild(div);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  toggleBtn.addEventListener('click', function () {
    chatBox.classList.toggle('hidden');
  });

  closeBtn.addEventListener('click', function () {
    chatBox.classList.add('hidden');
  });

  chatForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    appendMessage(text, 'user', false);
    chatInput.value = '';

    setTimeout(function () {
      appendMessage(buildReply(text), 'bot', false);
    }, 500);
  });

  // Запись голосового сообщения
  let mediaRecorder = null;
  let chunks = [];
  let recording = false;

  voiceBtn.addEventListener('click', async function () {
    if (!recording) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        appendMessage('Ваш браузер не поддерживает запись с микрофона.', 'bot', false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        chunks = [];

        mediaRecorder.ondataavailable = function (e) {
          if (e.data.size > 0) chunks.push(e.data);
        };

        mediaRecorder.onstop = function () {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          appendMessage('<audio controls src="' + url + '"></audio>', 'user', true);
          stream.getTracks().forEach(function (t) { t.stop(); });

          setTimeout(function () {
            appendMessage(pickRandom([
              'Голосовое получил! Послушаю на перемене.',
              'Спасибо за голосовое, скоро отвечу!',
              'Аудио дошло, всё отлично слышно.'
            ]), 'bot', false);
          }, 600);
        };

        mediaRecorder.start();
        recording = true;
        voiceBtn.classList.add('recording');
        voiceBtn.textContent = '⏹';
      } catch (err) {
        appendMessage('Нет доступа к микрофону. На GitHub Pages (HTTPS) запись заработает после разрешения.', 'bot', false);
      }
    } else {
      mediaRecorder.stop();
      recording = false;
      voiceBtn.classList.remove('recording');
      voiceBtn.textContent = '🎤';
    }
  });
}
