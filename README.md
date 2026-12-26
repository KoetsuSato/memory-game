# しんけいすいじゃく

幼児向けの神経衰弱ゲームです。ひらがな、カタカナ、どうぶつ、きもち、てんき、かずで遊べます。
クリアするとシールがもらえ、集めたシールは背景に貼って遊べます。

- `docs/` … ゲーム本体（GitHub Pagesで公開）
- `docs/data.js` … 絵柄とシールのデータ
- `docs/scenes.js` … シールあそびの背景
- `docs/sw.js` … オフラインで遊ぶための仕組み
- `update-version.js` … `docs/` を変えたら公開前に実行する（`node update-version.js`）
- `server.js` … 手元で試すときのサーバー（`node server.js`）

シールと貼った絵は、遊んでいる端末のブラウザにだけ保存されます。
