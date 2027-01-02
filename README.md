# GYM LOG

トレーニングをスマートフォンで記録する静的 Web アプリです。利用時のログインやアプリサーバーは不要です。

## 使い方

- 追加：日付、この日の記録、次のトレーニング候補（7日以上記録のない部位）、種目検索と部位フィルタ、種目一覧、新しい種目。前回の同じ種目のセットと、その日より前の最大重量推移グラフ（kg記録がある場合）を参照して入力できます。日付選択のカレンダーには「今日」ボタンと端末標準の日付選択があり、過去の日付を選ぶと記録タブのその日の詳細へ移動します。
- 記録：月別カレンダー、期間を選べる日付別履歴。日付詳細から記録を編集したり、入力し忘れた種目を追加できます。記録の編集では入力済みセットを直接表示します。
- 分析：年の月別頻度グラフ、月・年の集計対象、月・年の実施日数、部位別の実施日数・セット数（直近7/30/90日、大分類／詳細分類、部位順／頻度順）、最大重量の推移（種目名検索）、種目ごとの実施頻度。
- 部位集計は主な部位のみ。大分類は6部位、詳細分類は12部位。過去の記録は種目名で判別可能な場合のみ細分化し、判別不能な大分類は詳細未設定として表示します。種目編集で部位を変更でき、設定不明のマルチプレスや独自種目は未分類として扱います。
- 各種目のコツ・注意事項を確認できます。
- 設定：JSONのバックアップと読み込み。

## ローカル実行

```sh
python -m http.server 8000
```

http://localhost:8000/ を開きます。

## システム構成

```mermaid
flowchart LR
    Dev["開発・PRレビュー"] --> Repo["GitHub<br/>gym-record / main"]
    Repo -->|"mainへの反映で自動ビルド"| Build["Cloudflare Pages<br/>公開ファイル抽出"]
    Build --> CDN["Cloudflare CDN<br/>*.pages.dev"]
    CDN -->|"HTTPS・静的ファイル"| App["スマホ / PC<br/>GYM LOG (PWA)"]
    App <-->|"記録の読み書き"| Storage[("端末内 localStorage")]
    App <-->|"手動入出力"| Backup["JSONバックアップ"]
    Repo -. 移行期間中 .-> Old["既存 GitHub Pages"]
```

個人のトレーニング記録は端末内に保存します。GitHubやCloudflareに記録データを送らず、サーバーやDBは利用しません。ブラウザで実行するHTML・CSS・JavaScriptは公開されますが、Cloudflareには仕様書・テスト・開発用ファイルを配信しません。GitHubリポジトリ自体の公開範囲はGitHubの設定に従います。

## Cloudflare Pages（自動デプロイ）

公開URL: **https://gym-log-jp.pages.dev/**

GitHub連携による自動デプロイを設定済みです。初回セットアップ時はCloudflare管理画面でプロジェクトを作成し、リポジトリへのアクセスを許可します。

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) の Workers & Pages から Pages の Git リポジトリをインポート。
2. `tele-goat/gym-record` を選択（GitHubへのアクセス許可はこのリポジトリに限定）。
3. 以下の設定でデプロイ。

| 設定 | 値 |
| --- | --- |
| プロジェクト名 | `gym-log-jp` |
| Production branch | `main` |
| Framework preset | None |
| Root directory | リポジトリルート |
| Build command | `node scripts/build-pages.cjs` |
| Build output directory | `dist` |

初回公開後は、main に変更を反映すると自動デプロイされます。公開URLは https://gym-log-jp.pages.dev/ です。

ビルドは公開ファイルだけを `dist/` にコピーし、静的ファイルのハッシュからService Workerのキャッシュを更新します。追加のnpm依存関係は不要です。

ローカルで公開内容を確認する場合：

```sh
node scripts/build-pages.cjs
python -m http.server 8000 --directory dist
```

## 既存 GitHub Pages（移行期間中）

GitHubユーザー名変更後のPages URLは https://tele-goat.github.io/gym-record/ です（公開設定・稼働状況は別途確認）。旧URL `https://ishihara-goat.github.io/gym-record/` は旧ユーザー名に依存するため、新しい案内には使用しません。
新URLはオリジンが異なるため、旧URLで保存したJSONを新URLの設定画面から読み込んでください。ホーム画面への追加も新URLで行ってください。

## データの取り扱い

- [トレーニング記録のデータ形式（v1）](docs/data-format.md)
- [JSON Schema（新規データの推奨形式）](docs/gym-log-v1.schema.json)
- [サンプルJSON（架空データ）](docs/gym-log.example.json)

記録はブラウザのlocalStorageに保存されます。リポジトリに個人の記録は含まれません。
旧gym-recordの同じ保存領域にあるworkoutは初回のみ変換します。旧データは削除しません。
旧方式は単位を全体設定で管理していたため、変換には保存されている単位を使用します。
旧アプリの有酸素運動の距離・レベル・コメントはメモとして保持します。
別URLや端末への移行は設定からJSONをバックアップし、新しいアプリで読み込んでください。
読み込みは現在のデータを置換するため、事前にバックアップしてください。
