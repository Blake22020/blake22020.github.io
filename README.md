# Blake — портфолио

Одностраничное портфолио на Vite. Включает разделы о Blake и стеке, кейсы WhiteBeard и Habitat, версии RU/EN, контакты, интерактивную WebGL-сцену и стеклянные линзы с оптическим преломлением.

```bash
npm ci
npm run dev
npm run build
npm run preview
```

Production-сборка находится в `dist/`. Относительные пути подходят для обычного хостинга и GitHub Pages в подкаталоге.

## Материалы

- [WhiteBeard](https://whitebeard.online/) — скриншот сайта и содержание кейса.
- [Habitat](https://whitebeard.online/habitat) — исходные утренняя и вечерняя сцены и описание возможностей.
- [Blake22020 на GitHub](https://github.com/blake22020) — публичный профиль. Технические сведения о WhiteBeard взяты из README локального репозитория проекта.
- [Refero Styles: Linear](https://styles.refero.design/style/90ce5883-bb24-4466-93f7-801cd617b0d1) — референс для тонких линий, контраста и ограниченной палитры.
- [Bruno Simon](https://www.bruno-simon.com/) — референс для интерактивного 3D в портфолио.
- [kube.io: Liquid Glass in the Browser](https://kube.io/blog/liquid-glass-css-svg/) и [GoogleChromeLabs](https://github.com/GoogleChromeLabs/css-web-ui-demos/tree/main/html-in-canvas/public/assets/liquid_glass_reference) — референсы для SVG displacement и бликов. В Chromium карта преломления деформирует реальный фон. В остальных браузерах используется непрозрачный контрол с бликом.
- Лицензии шрифтов [Manrope](public/media/manrope-OFL.txt) и [Unbounded](public/media/unbounded-OFL.txt).
