# Twemoji Flags (Subset)

`TwemojiFlags.woff2` ist ein auf Länderflaggen reduzierter Subset des
[Twemoji Mozilla](https://github.com/mozilla/twemoji-colr)-Fonts.

- **Zeichen:** nur `U+1F1E6–U+1F1FF` (Regional Indicator / Länderflaggen)
- **Größe:** ~77 KB (WOFF2)
- **Erzeugung:** `pyftsubset Twemoji.Mozilla.ttf --unicodes=U+1F1E6-1F1FF --layout-features="*" --flavor=woff2 --output-file=TwemojiFlags.woff2`
- **Quelle:** https://github.com/mozilla/twemoji-colr/releases/tag/v0.7.0 (`Twemoji.Mozilla.ttf`)

## Lizenz

- Code des Twemoji-Mozilla-Projekts: Apache License 2.0
- Emoji-Grafiken (Twemoji): CC BY 4.0 – https://github.com/twitter/twemoji#license

Der Font enthält ausschließlich die Flaggen-Glyphen; die Attribution gilt
für die zugrunde liegenden Twemoji-Grafiken.
