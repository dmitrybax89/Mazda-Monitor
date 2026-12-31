# Mazda Monitor

[English](README.md) · **Русский** · [Українська](docs/README.uk.md) · [Español](docs/README.es.md) · [Deutsch](docs/README.de.md) · [Polski](docs/README.pl.md) · [Français](docs/README.fr.md) · [Italiano](docs/README.it.md) · [Português](docs/README.pt.md) · [Türkçe](docs/README.tr.md) · [Čeština](docs/README.cs.md) · [Română](docs/README.ro.md) · [Nederlands](docs/README.nl.md)

[Установка с USB](START-RU.txt) · [Управление](tweaks/mazda-monitor-beta10/README.ru.md) · [Галерея · 20 снимков](docs/gallery.ru.md)

Mazda Monitor превращает экран Mazda Connect в дополнительную приборку. После холодного запуска видно, как прогревается двигатель, какую передачу выбрала коробка и как на модели Mazda6 загораются фары.

> **Перед загрузкой** · Сборка проверена только на компьютере. Целевая машина — Mazda6 GT 2016 (Северная Америка), 2.5 АКПП, CMU 74.00.324 NA N. Нужна [подготовленная флешка MZD v74 Tweaks 2.0.0](https://github.com/piotrmocko/mzd-v74-tweaks/blob/2.0.0/wiki/Getting-started.md) с GUI API 2. Beta9 устанавливать заранее не нужно.

![Grand Touring II с включённым дальним светом](docs/01.jpg)

*Примеры приборок сняты в Beta9 с демонстрационными данными. Экран выбора языка ниже — из Beta10.*

**[Скачать Beta10 · предварительная версия](https://github.com/dmitrybax89/Mazda-Monitor/releases/download/v0.10.0/Mazda-Monitor-Beta10-0.10.0.zip)** · [Описание релиза](https://github.com/dmitrybax89/Mazda-Monitor/releases/tag/v0.10.0)

Для установки скачайте ZIP по ссылке выше. **Code → Download ZIP** содержит весь репозиторий, включая демо для компьютера и [предыдущую версию Beta9](tweaks/mazda-monitor-beta9/README.ru.md).

## Beta10 · 0.10.0 · 13 языков

English · Українська · Русский · Español · Deutsch · Polski · Français · Italiano · Português · Türkçe · Čeština · Română · Nederlands

На «Обзоре» отклоните шайбу вверх, поверните до нужного языка и нажмите. Можно также выбрать **Settings → Language** или нажать код языка на вкладке с данными. Back отменяет выбор.

[Установка и управление](tweaks/mazda-monitor-beta10/README.ru.md) · [Демо для компьютера](tools/preview_beta10.html)

Для демо откройте HTML в распакованной копии репозитория. Данные смоделированы. Проверка на машине ещё не проводилась.

**Beta10 · 0.10.0 · Экспериментальная версия**

Снимки сделаны на компьютере в разрешении 800 × 480 с демонстрационными показаниями. Эту сборку ещё предстоит проверить на автомобиле. Пользуйтесь приложением на стоянке. Ориентируйтесь на предупреждения штатной панели.

## Подойдёт ли для моей машины?

Целевая конфигурация — **Mazda6 Grand Touring 2016** для Северной Америки, 2.5 АКПП, CMU **74.00.324 NA N**, [MZD v74 Tweaks 2.0.0](https://github.com/piotrmocko/mzd-v74-tweaks/tree/2.0.0) с GUI API 2. Другие модели, регионы и прошивки пока не проверены. Приложение читает данные автомобиля и не меняет его настройки.

## Выберите приборку

| Grand Touring II · 01 | Powertrain X · 14 | Minimal · 15 |
| --- | --- | --- |
| Коснитесь машины, чтобы сменить ракурс. На экране видны свет, тахометр и температуры. | Силовая установка под полупрозрачным кузовом и индикаторы систем. Доступны три варианта машины. | Крупная скорость, передача, обороты и температуры. Нажмите на скорость для возврата к Grand Touring II. |

| Powertrain X | Minimal |
| --- | --- |
| ![Автомобиль в разрезе](docs/14.jpg) | ![Крупный цифровой спидометр](docs/15.jpg) |

## Как меняется приборка

| Холодный запуск · 33 °C | Трек CarPlay и передача D6 |
| --- | --- |
| [![Холодный запуск · 33 °C](docs/cold.jpg)](docs/cold.jpg) | [![Трек CarPlay и передача D6](docs/media.jpg)](docs/media.jpg) |

| Торможение и стоп-сигналы | Дворники и противотуманные фары |
| --- | --- |
| [![Торможение и стоп-сигналы](docs/brake.jpg)](docs/brake.jpg) | [![Дворники и противотуманные фары](docs/fog.jpg)](docs/fog.jpg) |

[Галерея · 20 снимков](docs/gallery.ru.md)

![Выбор языка](docs/beta10-language.jpg)

## Первый запуск Beta10

1. Распакуйте [Mazda-Monitor-Beta10-0.10.0.zip](https://github.com/dmitrybax89/Mazda-Monitor/releases/download/v0.10.0/Mazda-Monitor-Beta10-0.10.0.zip). Скопируйте только папку `mazda-monitor-beta10` в каталог `tweaks` на подготовленной флешке. [Инструкция](START-RU.txt).
2. После установки откройте **Applications → Mazda Monitor beta10**. По умолчанию включены английский язык, км/ч и °C.
3. Отклоните шайбу вверх, выберите **Русский** и нажмите на шайбу. Для смены единиц нажмите её ещё раз на «Обзоре».
4. Отклоните шайбу **вниз** или нажмите шестерёнку. В пункте **Тема** доступны все три приборки. Вращайте шайбу для выбора пункта и нажимайте для изменения значения.

[Все вкладки и настройки](tweaks/mazda-monitor-beta10/README.ru.md) · [Сообщить об ошибке](https://github.com/dmitrybax89/Mazda-Monitor/issues)

Укажите модель, год, регион, версию CMU, тему и шаги для повторения ошибки. Скройте координаты, VIN, название трека и личные данные. Не публикуйте исходные логи и дампы.
