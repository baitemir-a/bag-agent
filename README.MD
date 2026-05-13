# bug-agent

Локальный трекер багов с AI-агентом. Аналитик заполняет форму → агент сам находит причину, чинит код, делает commit и push.

## Структура

```
/projects
  /your-app       ← твой проект
  /bug-agent      ← этот проект
    /bugs         ← JSON файлы с багами (создаётся автоматически)
    /media        ← скриншоты (создаётся автоматически)
    server.js
    index.html
    package.json
```

## Установка

```bash
cd bug-agent
npm install
```

## Настройка

Открой `server.js` и укажи путь к своему проекту (строка 14):

```js
const PROJECT_PATH = path.join(__dirname, '..', 'your-app');
// или абсолютный путь:
const PROJECT_PATH = '/Users/me/projects/my-app';
```

Убедись что Claude Code установлен:

```bash
npm install -g @anthropic-ai/claude-code
claude --version
```

## Запуск

```bash
npm start
# или с авто-рестартом при изменениях:
npm run dev
```

Открой http://localhost:3333

## Как это работает

1. Заполняешь форму — название, описание, скриншоты, приоритет
2. Баг сохраняется в `/bugs/bug-*.json` и скриншоты в `/media/`
3. Нажимаешь **▶ run agent**
4. Локально запускается `claude --print "..."` в директории твоего проекта
5. Лог агента стримится в браузер в реальном времени через SSE
6. Агент делает `git commit` + `git push` в dev ветку
7. Статус бага обновляется: `done` или `error`

## Git

Убедись что в твоём проекте активна dev-ветка:

```bash
cd your-app
git checkout dev
# или
git checkout -b dev
```

## Безопасность

- Всё локально, ничего не уходит в интернет (кроме запросов Claude Code к Anthropic API)
- `bug-agent` можно добавить в gitignore твоего проекта или хранить рядом — как удобнее
- Скриншоты и JSON с описанием багов хранятся только на твоей машине