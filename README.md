# pi-deep-research

Extension для [Pi coding agent](https://github.com/earendil-works/pi) (проверено на **Pi 1.11.0**), который проводит deep research по теме и генерирует статью в виде self-contained HTML-файла.

## Что умеет

Команда `/deep-research <тема>` выполняет полный цикл:

1. **Планирование** — активная модель Pi разбивает тему на 6–8 поисковых запросов (обзор, история, ключевые игроки, последние разработки, риски, перспективы) и определяет язык.
2. **Уточнения** — если тема неоднозначна, extension задаёт до 3 уточняющих вопросов (только в интерактивном TUI).
3. **Поиск** — запросы идут по бесплатным источникам: Wikipedia, arXiv, Hacker News (Algolia), Semantic Scholar, Crossref. В топ попадает до 30 источников с дедупликацией и релевансным ранжированием; топ-10 открываются для полного текста.
4. **Кросс-проверка** — модель извлекает ключевые факты и явно помечает противоречия между источниками.
5. **Статья** — модель пишет связный текст на языке темы (600–900 слов) с inline-цитатами `[n]`.
6. **HTML** — результат сохраняется как один self-contained `.html`-файл со встроенными стилями, якорями цитат и списком источников.

По умолчанию статья сохраняется в `./deep-research/` относительно текущей директории Pi.

## Требования

- Pi 1.11.0 или новее
- Node.js 22.19+
- Активная модель в Pi (extension использует её через `ctx.modelRegistry`)

## Установка

**Вариант A — копирование (без install):**

```bash
git clone https://github.com/Gribochek277/mistral-code-test-extension.git
cp -r mistral-code-test-extension/deep-research ~/.pi/agent/extensions/deep-research
```

**Вариант B — через Pi package:**

```bash
pi install git:github.com/Gribochek277/mistral-code-test-extension
```

Перезапустите Pi или выполните `/reload`.

## Использование

```
/deep-research transformer architectures
```

Прогресс показывается в статус-баре, результат — notification с путём к HTML-файлу.

## Конфигурация

Опциональный файл `~/.pi/agent/deep-research/config.json`:

```json
{
  "tavilyApiKey": "...",
  "exaApiKey": "...",
  "maxSources": 30,
  "maxQueries": 8,
  "perSourceResults": 5,
  "maxFullText": 10,
  "requestTimeoutMs": 15000,
  "notesPerSourceChars": 1500,
  "outputDir": "~/my-articles"
}
```

Все поля необязательны. Без ключей работает полностью бесплатно на пяти источниках выше. Ключи **Tavily** или **Exa** добавляют полноценный веб-поиск с полными текстами страниц.

## Ограничения

- Бесплатные источники — это научные и энциклопедические базы, а не полный веб-индекс. Для общих новостей и блогов без ключей покрытие ограничено Hacker News.
- Публичные API имеют rate limits; extension делает паузы между запросами (arXiv — 3 с).
- Качество статьи зависит от активной модели Pi.

## Разработка

```bash
npm install
npm test          # unit-тесты парсеров и HTML-рендера
npm run typecheck # строгий typecheck против типов Pi 1.11.0
```
