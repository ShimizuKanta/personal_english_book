# Personal English Book

イラストと英語音声付きの、書き込める英会話教材です。日常生活・旅行・仕事の7レッスンから始められます。

## Macで開く

開発環境は Node.js 26 と npm を使用します。初めて取得したときはプロジェクト内で `npm ci` を実行してください。

```zsh
cd ~/Projects/personal_english_book
npm run dev
```

[教材一覧を開く](http://127.0.0.1:5173/)。ターミナルから起動した場合は Control + C で停止できます。ポートを固定しているので、起動済みの場合はそのまま同じURLを開きます。

「日常生活」→「At a Café」を開き、通し再生やペンを試してください。閲覧に戻して和訳を開き、2ページ目で英作文に回答できます。最後に「完了にする」を押すとホームの進捗が変わります。

## 教材を作る

[教材の追加と生成プロンプト](docs/lesson-authoring.md) と [設計書](docs/personal_english_book_design.md) を参照してください。教材を追加したら `npm run catalog` を実行して再読み込みします。自動生成される public/lessons/index.json はコミット不要です。

## 確認と公開

- `npm test` で教材の移動と不正データ検出を確認します。
- `npm run build` で教材検証・一覧生成・TypeScriptのチェック後に dist を作ります。
- `npm run preview` で公開用ファイルを確認します。
- 同一の信頼できるWi-Fi上でiPadから試す場合は、ビルド後に `npm run preview -- --host 0.0.0.0` を実行し、表示される Network のURLをSafariで開きます。Macでプレビューが動いている間だけ利用できます。

GitHub Pages では公開する教材の内容と画像の権利を確認し、個人情報を含めずに使ってください。リポジトリの Settings → Pages → Build and deployment で GitHub Actions を選択し、main に反映します。初回の設定後は Actions から手動実行もできます。[ワークフロー](.github/workflows/deploy.yml) が npm ci、テスト、ビルドを実行し、成功した dist を公開します。配信先は Actions の実行結果で確認します。アプリは相対URLとハッシュで遷移します。

参考にした資料は [Vite の静的配信ガイド](https://vite.dev/guide/static-deploy.html#github-pages) と [GitHub の Pages デプロイ手順](https://github.com/actions/deploy-pages) です。

## 保存と対応端末

- iPad・iPhoneのSafari、Mac・Windows・LinuxのChromeを想定しています。指描画をオフにすると指でスクロールできます。Apple Pencil入力時に指描画がオフになります。実機によって筆圧やタッチ操作の違いがあります。
- 回答や手書きは端末内のIndexedDBに保存されます。別のブラウザ、URLのホストやポートが異なる環境とは同期されません。サイトデータの削除などで失われる場合があります。
- 英語音声はWeb Speech APIを使用します。声の選択肢やネットワーク利用は端末によって異なります。音声がない場合も学習できます。
- ログイン、バックアップ、オフライン保証はありません。公開済み教材はURLから閲覧できます。

## 実機での確認項目

iPad SafariでApple Pencilと指スクロールの併用、手のひらの接触、回転・拡大後の線、再生と停止、Safariを終了してからの復元を確認します。iPhoneでは指描画とキーボード、Windows/Linuxではマウス入力と英語音声の有無を確認します。

## 利用ライブラリ

React、React DOM、Perfect Freehand は MIT、idb は ISC、Lucide は ISC と一部のアイコンの MIT の条件を含みます。配信用の依存ライブラリの表記はビルド時に dist/licenses.md に出力します。開発用に Vite、TypeScript、Ajv を使用します。シーン画像とホームの風景は本プロジェクト用に作成したSVGです。
