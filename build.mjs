import fs from 'node:fs';
import path from 'node:path';

const root = '/workspace/refleksiya-kanikuly';
const styleCss = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
const audioJs = fs.readFileSync(path.join(root, 'src/audio.js'), 'utf8');
const roomCanvasJs = fs.readFileSync(path.join(root, 'src/room-canvas.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'src/app.js'), 'utf8');
const peerJs = fs.readFileSync('/workspace/cifrovaya-baige-repo/vendor/peerjs.min.js', 'utf8');
const qrJs = fs.readFileSync('/workspace/cifrovaya-baige-repo/vendor/qrcode.js', 'utf8');
const bgB64 = fs.readFileSync(path.join(root, 'assets/room_bg_1920x1080.jpg')).toString('base64');
const bgData = 'data:image/jpeg;base64,' + bgB64;

const safeScript = (s) => s.replace(/<\/script/gi, '<\\/script');

const html = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
  <title>Уютная новогодняя комната · Рефлексия</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231c1218'/%3E%3Cpolygon points='32,8 14,34 23,34 11,52 53,52 41,34 50,34' fill='%232c9e6f'/%3E%3Ccircle cx='32' cy='9' r='5' fill='%23f7c966'/%3E%3C/svg%3E">
  <style>${styleCss}</style>
</head>
<body>
  <!-- ==================== BIG SCREEN ROOM VIEW ==================== -->
  <div id="room-view" class="hidden">
    <div id="stage">
    <img id="room-bg" src="${bgData}" alt="" draggable="false">
    <canvas id="room-canvas"></canvas>

    <!-- Interactive Hotspots -->
    <div id="hotspot-layer">
      <div id="hs-fireplace" class="room-hotspot" role="button" aria-label="Подбросить дров в камин">
        <span class="hs-tip">🔥 Разжечь камин теплее</span>
      </div>
      <div id="hs-window" class="room-hotspot" role="button" aria-label="Тихий салют за окном">
        <span class="hs-tip">🎆 Тихий салют за окном</span>
      </div>
      <div id="hs-samovar" class="room-hotspot" role="button" aria-label="Самовар с чаем">
        <span class="hs-tip">☕ Налить тёплого чая</span>
      </div>
      <div id="hs-dombra" class="room-hotspot" role="button" aria-label="Домбра у камина">
        <span class="hs-tip">🎶 Послушать домбру</span>
      </div>
      <div id="hs-star" class="room-hotspot" role="button" aria-label="Переключить гирлянды">
        <span class="hs-tip">✨ Переключить огоньки гирлянд</span>
      </div>
    </div>

    <!-- Tree Ornaments & Photos -->
    <div id="ornament-layer"></div>
    </div>

    <!-- Top Bar -->
    <header class="top-bar">
      <div class="brand-card">
        <h1 class="brand-title">✨ Уютная новогодняя комната</h1>
        <p class="brand-sub">Нажимайте на камин, домбру, самовар, звезду или окно · вешайте шары и фото</p>
        <div class="warmth-row">
          <span>🎄 Огоньков на ёлке: <strong id="warmth-count">0</strong></span>
          <div class="warmth-track"><div id="warmth-fill" class="warmth-fill"></div></div>
        </div>
      </div>

      <div class="toolbar">
        <button id="btn-add-local" class="btn btn-primary" type="button">➕ Повесить с экрана</button>
        <button id="btn-fireworks" class="btn btn-firework" type="button">🎆 Тихий салют</button>
        <button id="btn-sound" class="btn" type="button">🔇 Звук выкл</button>
        <button id="btn-save-photo" class="btn" type="button">💾 Сохранить фото</button>
        <button id="btn-fullscreen" class="btn btn-icon" type="button" title="На весь экран">⛶</button>
        <button id="btn-clear" class="btn btn-icon" type="button" title="Очистить ёлку">🗑️</button>
      </div>
    </header>

    <!-- Arrival Toast -->
    <div id="toast-banner" role="status" aria-live="polite"></div>

    <!-- Collapsible QR Dock -->
    <aside class="qr-dock">
      <div id="qr-card" class="qr-card">
        <div class="qr-head">
          <span class="qr-title">📱 Повесьте свой шар</span>
          <span class="qr-status">
            <span id="host-status-dot" class="status-dot"></span>
            <span id="host-status-text">Подключение…</span>
          </span>
        </div>
        <div id="qr-small-box" class="qr-box" title="Нажмите, чтобы увеличить QR-код"></div>
        <p class="qr-desc">Наведите камеру телефона на QR-код, чтобы повесить пожелание или фото на ёлку</p>
        <div class="qr-code-pill">Комната: <strong id="qr-room-code"></strong></div>
        <div class="qr-actions">
          <button id="btn-qr-expand" class="btn" type="button">🔍 Крупнее</button>
          <button id="btn-qr-collapse" class="btn" type="button">Свернуть</button>
        </div>
      </div>
      <button id="qr-pill" class="qr-pill-btn hidden" type="button">📱 Показать QR-код</button>
    </aside>

    <!-- Subtle Contacts Corner -->
    <div class="contacts-corner">
      <button id="btn-contacts" class="contacts-pill" type="button">✨ Для приобретения или создания подобных игр · @skaibynadezhda</button>
    </div>
  </div>

  <!-- ==================== MOBILE PHONE CONTROLLER VIEW ==================== -->
  <main id="phone-view" class="hidden">
    <div class="phone-header">
      <div class="kz-ornament" aria-hidden="true"></div>
      <h1>🎄 Уютная новогодняя комната</h1>
      <p>Повесьте на общую ёлку светящийся шар с продолжением фразы «Сегодня вечером я…», тёплым пожеланием или своей фотографией</p>
      <div class="phone-status-pill">
        <span id="phone-status-dot" class="status-dot"></span>
        <span id="phone-status-text">Подключаемся…</span>
      </div>
    </div>

    <div class="phone-card">
      <div id="phone-success" class="phone-success hidden">
        ✨ Ваш шар уже сияет на ёлке! Можно повесить ещё один или добавить фотографию.
      </div>
      <div id="phone-error" class="phone-error hidden"></div>

      <div class="field">
        <label for="phone-name">Ваше имя или семья (по желанию)</label>
        <input id="phone-name" class="text-input" type="text" maxlength="60" placeholder="Например: Мама Аяны или Семья Сериковых">
      </div>

      <div class="field">
        <label for="phone-text">«Сегодня вечером я…» или ваше пожелание</label>
        <div id="phone-chips" class="chips"></div>
        <textarea id="phone-text" class="text-area" maxlength="240" placeholder="Напишите свои тёплые слова или нажмите на подсказку выше…"></textarea>
      </div>

      <div class="field">
        <label>Цвет шара на ёлке</label>
        <div id="phone-colors" class="color-row"></div>
      </div>

      <div class="field">
        <label>📸 Фотография на ёлочку (по желанию)</label>
        <div class="photo-picker">
          <label class="photo-upload-btn">
            <span>📷 Выбрать или сделать фото</span>
            <input id="phone-photo-input" type="file" accept="image/*">
          </label>
          <div id="phone-photo-preview" class="photo-preview-wrap hidden">
            <div class="photo-preview-circle"><img id="phone-photo-img" alt="Предпросмотр фото"></div>
            <button id="phone-photo-clear" class="btn btn-danger-ghost" type="button">Убрать</button>
          </div>
        </div>
      </div>

      <button id="phone-submit" class="btn btn-primary submit-big" type="button">✨ Повесить на ёлку</button>
    </div>

    <footer class="phone-footer">
      <div>Комната <strong id="phone-room-label"></strong> · Для приобретения или создания подобных игр обращайтесь:</div>
      <div class="phone-footer-links">
        <a class="ig" href="https://www.instagram.com/skaibynadezhda/" target="_blank" rel="noopener">Instagram · @skaibynadezhda</a>
        <a class="wa" href="https://wa.me/77760221292" target="_blank" rel="noopener">WhatsApp · +7 776 022 12 92</a>
      </div>
    </footer>
  </main>

  <!-- ==================== MODALS ==================== -->
  <!-- Big QR Modal -->
  <div id="modal-qr" class="modal-backdrop hidden">
    <div class="modal-card" style="text-align:center;">
      <button class="modal-close" type="button" data-close-modal aria-label="Закрыть">×</button>
      <h2 class="modal-title">📱 Подключитесь с телефона</h2>
      <p class="modal-sub">Наведите камеру на QR-код и повесьте на ёлку свой шар с пожеланием или фотографию</p>
      <div id="qr-big-box" class="big-qr-box"></div>
      <div class="qr-code-pill" style="display:inline-block;padding:6px 16px;font-size:15px;">Код комнаты: <strong id="qr-big-code"></strong></div>
      <p id="qr-big-url" class="big-qr-url"></p>
    </div>
  </div>

  <!-- Local Add Modal -->
  <div id="modal-add" class="modal-backdrop hidden">
    <div class="modal-card">
      <button class="modal-close" type="button" data-close-modal aria-label="Закрыть">×</button>
      <h2 class="modal-title">✨ Повесить шар или фото</h2>
      <p class="modal-sub">Продолжите фразу «Сегодня вечером я…», напишите тёплое пожелание или добавьте фотографию на ёлку</p>
      <div id="local-error" class="phone-error hidden"></div>

      <div class="field">
        <label for="local-name">Имя или семья (по желанию)</label>
        <input id="local-name" class="text-input" type="text" maxlength="60" placeholder="Например: Мама Аяны или Семья Сериковых">
      </div>

      <div class="field">
        <label for="local-text">Пожелание или продолжение «Сегодня вечером я…»</label>
        <div id="local-chips" class="chips"></div>
        <textarea id="local-text" class="text-area" maxlength="240" placeholder="Напишите свои тёплые слова…"></textarea>
      </div>

      <div class="field">
        <label>Цвет шара</label>
        <div id="local-colors" class="color-row"></div>
      </div>

      <div class="field">
        <label>📸 Фотография на ёлочку (по желанию)</label>
        <div class="photo-picker">
          <label class="photo-upload-btn">
            <span>📷 Выбрать фото</span>
            <input id="local-photo-input" type="file" accept="image/*">
          </label>
          <div id="local-photo-preview" class="photo-preview-wrap hidden">
            <div class="photo-preview-circle"><img id="local-photo-img" alt="Предпросмотр"></div>
            <button id="local-photo-clear" class="btn btn-danger-ghost" type="button">Убрать</button>
          </div>
        </div>
      </div>

      <button id="local-submit" class="btn btn-primary submit-big" type="button">✨ Повесить на ёлку</button>
    </div>
  </div>

  <!-- Ornament Zoom Modal -->
  <div id="modal-zoom" class="modal-backdrop hidden">
    <div class="modal-card">
      <button class="modal-close" type="button" data-close-modal aria-label="Закрыть">×</button>
      <div id="zoom-body"></div>
      <div class="zoom-footer">
        <button id="btn-delete-ornament" class="btn btn-danger-ghost" type="button">Убрать с ёлки</button>
        <button class="btn btn-primary" type="button" data-close-modal>Готово</button>
      </div>
    </div>
  </div>

  <!-- Confirm Clear Modal -->
  <div id="modal-clear" class="modal-backdrop hidden">
    <div class="modal-card" style="text-align:center;">
      <button class="modal-close" type="button" data-close-modal aria-label="Закрыть">×</button>
      <h2 class="modal-title">Очистить ёлку?</h2>
      <p class="modal-sub">Все шары, пожелания и фотографии будут сняты с ёлки. Вы можете сначала сохранить открытку кнопкой «💾 Сохранить фото».</p>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px;">
        <button class="btn" type="button" data-close-modal>Отмена</button>
        <button id="confirm-clear-btn" class="btn btn-primary" type="button">Да, очистить</button>
      </div>
    </div>
  </div>

  <!-- Contacts Modal -->
  <div id="modal-contacts" class="modal-backdrop hidden">
    <div class="modal-card" style="text-align:center;">
      <button class="modal-close" type="button" data-close-modal aria-label="Закрыть">×</button>
      <h2 class="modal-title">✨ Интерактивные игры и комнаты</h2>
      <p class="modal-sub">Для приобретения или создания подобных игр обращайтесь:</p>
      <div class="contacts-grid">
        <div class="contact-card">
          <div id="qr-ig" class="contact-qr"></div>
          <a class="contact-link ig" href="https://www.instagram.com/skaibynadezhda/" target="_blank" rel="noopener">Instagram · @skaibynadezhda</a>
        </div>
        <div class="contact-card">
          <div id="qr-wa" class="contact-qr"></div>
          <a class="contact-link wa" href="https://wa.me/77760221292" target="_blank" rel="noopener">WhatsApp · +7 776 022 12 92</a>
        </div>
      </div>
    </div>
  </div>

  <!-- Vendored offline-capable libraries -->
  <script>${safeScript(qrJs)}</script>
  <script>${safeScript(peerJs)}</script>
  <script>${safeScript(audioJs)}</script>
  <script>${safeScript(roomCanvasJs)}</script>
  <script>${safeScript(appJs)}</script>
</body>
</html>`;

fs.writeFileSync(path.join(root, 'uyutnaya_komnata_refleksiya.html'), html, 'utf8');
fs.writeFileSync(path.join(root, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(root, '.nojekyll'), '', 'utf8');

console.log('Built uyutnaya_komnata_refleksiya.html & index.html (' + (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB)');
