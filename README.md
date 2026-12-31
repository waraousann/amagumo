# 雨雲

VALORANTの構成評価、作戦、用語学習ができる無料Webアプリです。

公開予定URL: https://waraousann.github.io/amagumo/

## できること

- 全13マップ・全30エージェントの構成評価
  - S〜D総合評価
  - ランク帯適性
  - 強み・弱み
  - 入れ替え候補
  - 攻め／守り評価
  - 役割バランス詳細
  - 選択済みを残して空き枠だけ埋める「おすすめ」
- マップ、構成、攻守、ランクに合わせた作戦3パターン
- 検索・カテゴリ絞り込み付き用語表
- 終わりなしの用語4択クイズ
- ホーム画面追加用のPWA manifestとSVGアイコン

## 技術構成

ビルド不要の静的サイトです。

- `index.html`
- `assets/styles.css`
- `assets/data.js`：マップ、エージェント、ランク、用語データ
- `assets/logic.js`：構成評価、おすすめ、作戦生成ロジック
- `assets/app.js`：画面操作
- `manifest.webmanifest`
- `icon.svg`
- `sw.js`
- `.github/workflows/pages.yml`

外部CDNや外部画像には依存していません。相対パスで読み込むため、GitHub Pagesの `/amagumo/` 配下でも動きます。

## ローカル確認

任意の静的サーバーでこのフォルダを開いてください。例：

```bash
python3 -m http.server 8000
```

その後、ブラウザで `http://localhost:8000/` を開きます。

## GitHub Pages公開

`main` ブランチへpushすると、`.github/workflows/pages.yml` がGitHub Pagesへデプロイします。

初回公開時は、GitHubリポジトリの Settings → Pages で、Source が GitHub Actions になっていることを確認してください。ワークフロー内の `actions/configure-pages` でも Pages の有効化を試みます。

## 注意

- 構成評価と作戦は、公式評価ではなく雨雲の推定です。
- 要望欄は現在、送信先が未接続です。入力内容をコピーして開発者へ送る形になっています。コピーしただけでは送信されません。
- 雨雲は非公式のファンアプリであり、Riot Gamesの公式アプリではありません。

## 今後の予定

- 敵構成との相性評価
- 構成や評価結果の保存・共有
- ラウンド別・戦況別の作戦
- 要望が開発者に届く仕組み
- 評価データの定期見直し
